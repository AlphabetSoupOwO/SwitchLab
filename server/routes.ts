import { promisify } from 'util';
import zlib from 'zlib';
import type { Express, Request } from 'express';
import { generateForceCurve } from '../src/data/switches.ts';
import type { SwitchProfile } from '../src/types/switch.ts';
import { isSafeManifestAudioPath, toCdnUrl } from '../src/utils/cdnUrl.ts';
import { buildDspFallbackProvider, enrichSwitchProfile, scrapeSources } from './catalog.ts';
import { inferAcousticSignature, inferEstimatedPrice, inferHardwareSpecs, inferMountPins, inferSoundProfile, inferSpringSpec, inferSwitchType, pickVisualColors } from './inference.ts';
import { createRateLimiter, fetchAudioProxyCached, getCatalogSnapshotPayload, invalidateCatalogCache } from './proxyCache.ts';
import { runSourceScrape } from './scrapersAudio.ts';
import { fetchJsonSafe, sanitizeText, slugifyId, validateExternalHttpsUrl } from './security.ts';
import { analyzeRemoteWavDetailed } from './wavAnalyzer.ts';

const gzipAsync = promisify(zlib.gzip);
type ScrapeResult = Awaited<ReturnType<typeof runSourceScrape>>;

const SCRAPE_COOLDOWN_MS = 5 * 60_000;
const inFlightScrapes = new Map<string, Promise<ScrapeResult>>();
const lastScrapeAt = new Map<string, number>();

function isPlainBody(req: Request): boolean {
  return req.body === undefined || (typeof req.body === 'object' && req.body !== null && !Array.isArray(req.body));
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
  const scrapeLimiter = createRateLimiter(8, 60_000);
  const importLimiter = createRateLimiter(10, 60_000);
  const audioProxyLimiter = createRateLimiter(60, 60_000);

  app.get('/api/switches', (req, res) => {
    const { json, gzip, etag } = getCatalogSnapshotPayload();
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    res.setHeader('Vary', 'Accept-Encoding');
    if (req.headers['if-none-match'] === etag) {
      return res.status(304).end();
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const acceptEncoding = String(req.headers['accept-encoding'] || '');
    if (/\bgzip\b/i.test(acceptEncoding)) {
      res.setHeader('Content-Encoding', 'gzip');
      return res.send(gzip);
    }
    return res.send(json);
  });

  app.post('/api/scrape', scrapeLimiter, async (req, res) => {
    if (!isPlainBody(req)) {
      return res.status(400).json({ error: 'Invalid request body.' });
    }
    const requestedTier = typeof req.body?.tier === 'string' ? req.body.tier : '';
    const requested = typeof req.body?.sourceId === 'string' ? req.body.sourceId : '';
    if (requested && requested !== 'all' && !scrapeSources.some((s) => s.id === requested)) {
      return res.status(400).json({ error: 'Unknown scrape source ID.' });
    }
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
    const snapshot = getCatalogSnapshotPayload();
    const resultsJson = JSON.stringify(results);
    const payload = `{"results":${resultsJson},${snapshot.json.slice(1)}`;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Vary', 'Accept-Encoding');
    if (/\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''))) {
      res.setHeader('Content-Encoding', 'gzip');
      return res.send(await gzipAsync(payload, { level: 6 }));
    }
    return res.send(payload);
  });

  app.post('/api/scrape/import-pack', importLimiter, async (req, res) => {
    if (!isPlainBody(req)) {
      return res.status(400).json({ error: 'Invalid request body.' });
    }
    const manifestUrlRaw = typeof req.body?.manifestUrl === 'string' ? toCdnUrl(req.body.manifestUrl.trim()) : '';
    const customName = sanitizeText(req.body?.switchName || '', 60);
    try {
      const parsedUrl = validateExternalHttpsUrl(manifestUrlRaw);
      if (!parsedUrl.pathname.endsWith('.json')) {
        return res.status(400).json({ error: 'Manifest URL must point to a .json soundpack configuration file.' });
      }
      const parsedRaw = await fetchJsonSafe(parsedUrl.toString(), 8000, 2 * 1024 * 1024);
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
      if (!sampleFileName || !/\.(wav|mp3|ogg|flac)$/i.test(sampleFileName)) {
        return res.status(400).json({ error: 'No valid .wav, .mp3, .ogg, or .flac audio entry found in manifest.' });
      }
      const resolvedAudioUrl = toCdnUrl(new URL(sampleFileName, parsedUrl).toString());
      const resolvedAudioParsed = validateExternalHttpsUrl(resolvedAudioUrl);
      if (!isSafeManifestAudioPath(sampleFileName, parsedUrl, resolvedAudioParsed)) {
        return res.status(400).json({ error: 'Resolved audio path must stay within the sound-pack repository.' });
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
      const { buffer, contentType, etag } = await fetchAudioProxyCached(targetUrl.toString());
      res.setHeader('ETag', etag);
      res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
      if (req.headers['if-none-match'] === etag) {
        return res.status(304).end();
      }
      res.setHeader('Content-Type', contentType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', 'inline');
      return res.send(buffer);
    } catch (err) {
      return res.status(400).json({ error: err instanceof Error ? err.message : 'Audio proxy error' });
    }
  });
}
