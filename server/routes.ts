import crypto from 'crypto';
import type { Express, NextFunction, Request, Response } from 'express';
import { generateForceCurve } from '../src/data/switches.ts';
import type { SwitchProfile } from '../src/types/switch.ts';
import { hasValidAudioMagicBytes, toCdnUrl } from '../src/utils/cdnUrl.ts';
import { buildDspFallbackProvider, enrichSwitchProfile, getSnapshotBuiltAt, scrapeSources, switchCatalog } from './catalog.ts';
import { inferAcousticSignature, inferEstimatedPrice, inferHardwareSpecs, inferMountPins, inferSoundProfile, inferSpringSpec, inferSwitchType, pickVisualColors } from './inference.ts';
import { runSourceScrape } from './scrapersAudio.ts';
import { fetchBytesSafe, fetchJsonSafe, sanitizeText, slugifyId, validateExternalHttpsUrl } from './security.ts';
import { analyzeRemoteWavDetailed } from './wavAnalyzer.ts';

type ScrapeResult = Awaited<ReturnType<typeof runSourceScrape>>;

const SCRAPE_COOLDOWN_MS = 60_000;
const inFlightScrapes = new Map<string, Promise<ScrapeResult>>();
const lastScrapeAt = new Map<string, number>();

const SAFE_AUDIO_CONTENT_TYPES = new Set([
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/flac',
  'audio/x-flac',
  'application/octet-stream',
]);

let cachedCatalogJson: string | null = null;
let cachedCatalogEtag = '';
let cachedCatalogSize = -1;

function getCatalogSnapshotPayload(): { json: string; etag: string } {
  const currentSize = switchCatalog.size;
  if (cachedCatalogJson && cachedCatalogSize === currentSize) {
    return { json: cachedCatalogJson, etag: cachedCatalogEtag };
  }
  const json = JSON.stringify({
    switches: Array.from(switchCatalog.values()),
    sources: scrapeSources,
    totalCount: currentSize,
    builtAt: getSnapshotBuiltAt(),
  });
  cachedCatalogJson = json;
  cachedCatalogSize = currentSize;
  cachedCatalogEtag = `"${crypto.createHash('sha1').update(json).digest('hex').slice(0, 16)}"`;
  return { json, etag: cachedCatalogEtag };
}

function invalidateCatalogCache() {
  cachedCatalogJson = null;
  cachedCatalogSize = -1;
}

function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (hits.size > 5000) {
      for (const [k, v] of hits.entries()) {
        if (v.resetAt <= now) hits.delete(k);
      }
    }
    const key = req.ip || 'unknown';
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > maxRequests) {
      const retrySec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      return res.status(429).json({ error: 'Rate limit exceeded. Please wait briefly before retrying.' });
    }
    return next();
  };
}

async function runDeduplicatedScrape(sourceId: string): Promise<ScrapeResult> {
  const now = Date.now();
  const last = lastScrapeAt.get(sourceId) || 0;
  const meta = scrapeSources.find((s) => s.id === sourceId);
  if (meta && meta.status === 'synced' && now - last < SCRAPE_COOLDOWN_MS) {
    return { sourceId, ok: true, count: meta.itemsCount };
  }
  const active = inFlightScrapes.get(sourceId);
  if (active) return active;

  const job = runSourceScrape(sourceId)
    .then((result) => {
      if (result.ok) {
        lastScrapeAt.set(sourceId, Date.now());
        invalidateCatalogCache();
      }
      return result;
    })
    .finally(() => {
      inFlightScrapes.delete(sourceId);
    });
  inFlightScrapes.set(sourceId, job);
  return job;
}

export function registerApiRoutes(app: Express) {
  const scrapeLimiter = createRateLimiter(12, 60_000);
  const importLimiter = createRateLimiter(10, 60_000);
  const audioProxyLimiter = createRateLimiter(60, 60_000);

  app.get('/api/switches', (req, res) => {
    const { json, etag } = getCatalogSnapshotPayload();
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    if (req.headers['if-none-match'] === etag) {
      return res.status(304).end();
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.send(json);
  });

  app.post('/api/scrape', scrapeLimiter, async (req, res) => {
    const requestedTier = typeof req.body?.tier === 'string' ? req.body.tier : '';
    const requested = typeof req.body?.sourceId === 'string' ? req.body.sourceId : '';
    const targets = requestedTier === 'extended'
      ? scrapeSources.filter((s) => s.tier === 'extended').map((s) => s.id)
      : requestedTier === 'default'
        ? scrapeSources.filter((s) => s.tier === 'default').map((s) => s.id)
        : requested === 'all'
          ? scrapeSources.map((s) => s.id)
          : requested
            ? [requested]
            : scrapeSources.filter((s) => s.unlocked).map((s) => s.id);
    const results = await Promise.all(targets.map((t) => runDeduplicatedScrape(t)));
    res.json({ results, switches: Array.from(switchCatalog.values()), sources: scrapeSources });
  });

  app.post('/api/scrape/import-pack', importLimiter, async (req, res) => {
    const manifestUrlRaw = typeof req.body?.manifestUrl === 'string' ? toCdnUrl(req.body.manifestUrl.trim()) : '';
    const customName = sanitizeText(req.body?.switchName || '', 60);
    try {
      const parsedUrl = validateExternalHttpsUrl(manifestUrlRaw);
      if (!parsedUrl.pathname.endsWith('.json')) {
        return res.status(400).json({ error: 'Manifest URL must point to a .json soundpack configuration file.' });
      }
      const parsedRaw = await fetchJsonSafe(parsedUrl.toString());
      if (!parsedRaw || typeof parsedRaw !== 'object' || Array.isArray(parsedRaw)) {
        return res.status(400).json({ error: 'Sound-pack manifest must be a JSON object.' });
      }
      const json = parsedRaw as Record<string, unknown>;
      const packTitle = customName || sanitizeText(json?.name || 'Imported Switch Pack', 60) || 'Imported Switch Pack';
      const defines = json?.defines || json?.definitions || json?.defs;
      let sampleFileName = typeof json?.sound === 'string' ? sanitizeText(json.sound, 200) : '';
      if (!sampleFileName && defines && typeof defines === 'object' && !Array.isArray(defines)) {
        for (const [k, val] of Object.entries(defines as Record<string, unknown>).slice(0, 250)) {
          if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
          if (typeof val === 'string' && /\.(wav|mp3|ogg|flac)$/i.test(val.trim())) {
            sampleFileName = sanitizeText(val, 200);
            break;
          }
        }
      }
      if (!sampleFileName || sampleFileName.startsWith('//') || sampleFileName.includes('\\') || !/\.(wav|mp3|ogg|flac)$/i.test(sampleFileName)) {
        return res.status(400).json({ error: 'No valid .wav, .mp3, .ogg, or .flac audio entry found in manifest.' });
      }
      const resolvedAudioUrl = toCdnUrl(new URL(sampleFileName, parsedUrl).toString());
      const resolvedAudioParsed = validateExternalHttpsUrl(resolvedAudioUrl);
      if (!/\.(wav|mp3|ogg|flac)$/i.test(resolvedAudioParsed.pathname)) {
        return res.status(400).json({ error: 'Resolved audio URL must point to a valid audio file.' });
      }

      const type = inferSwitchType('', packTitle);
      const specs = inferHardwareSpecs(packTitle, type);
      const wavDetailed = await analyzeRemoteWavDetailed(resolvedAudioUrl, type);
      const sig = wavDetailed?.signature || inferAcousticSignature(type, specs.bottomOutForce, packTitle, specs);
      const nowIso = new Date().toISOString();
      const brand = packTitle.split(' ')[0] || 'Imported';
      const rawSwitch: SwitchProfile = {
        id: `imported-${slugifyId(packTitle) || 'custom-pack'}`,
        name: packTitle,
        brand,
        type,
        ...specs,
        springSpec: inferSpringSpec(packTitle, specs.bottomOutForce),
        mountPins: inferMountPins(packTitle),
        soundProfile: inferSoundProfile(type, sig),
        description: '',
        colors: pickVisualColors(packTitle, type),
        forceCurve: generateForceCurve(type, specs.actuationForce, specs.bottomOutForce, specs.preTravel, specs.totalTravel),
        acousticSignature: sig,
        acousticTelemetry: wavDetailed?.telemetry,
        audioAnalyzed: Boolean(wavDetailed),
        pricePerSwitchUsd: inferEstimatedPrice(packTitle, brand, specs.stemMaterial, specs.bottomHousing),
        providers: [
          {
            providerId: 'mechvibes-pack',
            providerName: 'Imported Pack Audio',
            micSetup: `Remote Pack Stream · ${sanitizeText(sampleFileName, 32)}`,
            boardContext: 'Custom Public Repository Pack',
            audioUrl: resolvedAudioParsed.hostname === 'cdn.jsdelivr.net'
              ? resolvedAudioUrl
              : `/api/audio-proxy?url=${encodeURIComponent(resolvedAudioUrl)}`,
            sourceUrl: parsedUrl.toString(),
            scrapedAt: nowIso,
            isVerifiedLive: true,
          },
          buildDspFallbackProvider(parsedUrl.toString(), nowIso),
        ],
        sourceOrigin: 'imported',
        scrapedMetadata: {
          sourceRepos: [{ sourceId: 'imported', sourceName: 'Custom Sound Pack Manifest', repoUrl: parsedUrl.toString(), filePath: sampleFileName, scrapedAt: nowIso }],
          audioPackAssets: {
            packName: packTitle,
            totalFiles: defines && typeof defines === 'object' ? Math.min(250, Object.keys(defines as Record<string, unknown>).length) : 1,
            sampleFilenames: [sampleFileName],
            formatSummary: sampleFileName.split('.').pop()?.toUpperCase() || 'AUDIO',
          },
        },
      };
      const enriched = enrichSwitchProfile(rawSwitch, wavDetailed ? { source: 'audio-waveform' } : undefined);
      // Keep user-imported sound packs scoped to the requesting viewer's browser cache
      return res.json({ imported: enriched });
    } catch (err) {
      return res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to import sound-pack manifest.' });
    }
  });

  app.get('/api/audio-proxy', audioProxyLimiter, async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? toCdnUrl(req.query.url) : '';
    try {
      const targetUrl = validateExternalHttpsUrl(rawUrl);
      if (!/\.(wav|mp3|ogg|flac)$/i.test(targetUrl.pathname)) {
        return res.status(400).json({ error: 'Only audio file extensions (.wav, .mp3, .ogg, .flac) are supported.' });
      }
      const { bytes, contentType } = await fetchBytesSafe(
        targetUrl.toString(),
        5 * 1024 * 1024,
        'audio/*',
        8000,
        'SwitchLab-Audio-Proxy/1.0'
      );
      if (!hasValidAudioMagicBytes(bytes)) {
        return res.status(400).json({ error: 'Audio file failed format signature or size validation.' });
      }

      const normalizedType = contentType.split(';')[0].trim().toLowerCase();
      const safeContentType = SAFE_AUDIO_CONTENT_TYPES.has(normalizedType) ? normalizedType : 'audio/mpeg';
      res.setHeader('Content-Type', safeContentType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
      return res.send(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength));
    } catch (err) {
      return res.status(400).json({ error: err instanceof Error ? err.message : 'Audio proxy error' });
    }
  });
}
