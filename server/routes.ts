import type { Express } from 'express';
import { generateForceCurve } from '../src/data/switches.ts';
import type { SwitchProfile } from '../src/types/switch.ts';
import { hasValidAudioMagicBytes, toCdnUrl } from '../src/utils/cdnUrl.ts';
import { buildDspFallbackProvider, enrichSwitchProfile, getSnapshotBuiltAt, scrapeSources, switchCatalog, upsertScrapedSwitch } from './catalog.ts';
import { inferAcousticSignature, inferEstimatedPrice, inferHardwareSpecs, inferMountPins, inferSoundProfile, inferSpringSpec, inferSwitchType, pickVisualColors } from './inference.ts';
import { runSourceScrape } from './scrapersAudio.ts';
import { fetchJsonSafe, sanitizeText, slugifyId, validateExternalHttpsUrl } from './security.ts';
import { analyzeRemoteWavDetailed } from './wavAnalyzer.ts';

export function registerApiRoutes(app: Express) {
  app.get('/api/switches', (_req, res) => {
    res.json({
      switches: Array.from(switchCatalog.values()),
      sources: scrapeSources,
      totalCount: switchCatalog.size,
      builtAt: getSnapshotBuiltAt(),
    });
  });

  app.post('/api/scrape', async (req, res) => {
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
    const results = await Promise.all(targets.map((t) => runSourceScrape(t)));
    res.json({ results, switches: Array.from(switchCatalog.values()), sources: scrapeSources });
  });

  app.post('/api/scrape/import-pack', async (req, res) => {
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
      const packTitle = customName || sanitizeText(json?.name || 'Imported Switch Pack', 60);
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
      if (!/\.(wav|mp3|ogg|flac)$/i.test(resolvedAudioParsed.pathname)) {
        return res.status(400).json({ error: 'Resolved audio URL must point to a valid audio file.' });
      }

      const type = inferSwitchType('', packTitle);
      const specs = inferHardwareSpecs(packTitle, type);
      const wavDetailed = await analyzeRemoteWavDetailed(resolvedAudioUrl, type);
      const sig = wavDetailed?.signature || inferAcousticSignature(type, specs.bottomOutForce, packTitle, specs);
      const nowIso = new Date().toISOString();
      const rawSwitch: SwitchProfile = {
        id: `imported-${slugifyId(packTitle)}`,
        name: packTitle,
        brand: packTitle.split(' ')[0] || 'Imported',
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
        pricePerSwitchUsd: inferEstimatedPrice(packTitle, packTitle.split(' ')[0] || 'Imported', specs.stemMaterial, specs.bottomHousing),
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
            totalFiles: defines && typeof defines === 'object' ? Object.keys(defines as Record<string, unknown>).length : 1,
            sampleFilenames: [sampleFileName],
            formatSummary: sampleFileName.split('.').pop()?.toUpperCase() || 'AUDIO',
          },
        },
      };
      const enriched = enrichSwitchProfile(rawSwitch, wavDetailed ? { source: 'audio-waveform' } : undefined);
      upsertScrapedSwitch(enriched, wavDetailed ? { source: 'audio-waveform' } : undefined);
      return res.json({ imported: enriched, switches: Array.from(switchCatalog.values()) });
    } catch (err) {
      return res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to import sound-pack manifest.' });
    }
  });

  app.get('/api/audio-proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? toCdnUrl(req.query.url) : '';
    try {
      const targetUrl = validateExternalHttpsUrl(rawUrl);
      if (!/\.(wav|mp3|ogg|flac)$/i.test(targetUrl.pathname)) {
        return res.status(400).json({ error: 'Only audio file extensions (.wav, .mp3, .ogg, .flac) are supported.' });
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const upstream = await fetch(targetUrl.toString(), {
        signal: controller.signal,
        headers: { 'User-Agent': 'SwitchLab-Audio-Proxy/1.0' },
      });
      clearTimeout(timer);
      if (!upstream.ok) return res.status(502).json({ error: `Upstream audio returned ${upstream.status}` });
      if (upstream.url) validateExternalHttpsUrl(upstream.url);

      const contentType = upstream.headers.get('content-type') || 'audio/wav';
      const contentLength = Number(upstream.headers.get('content-length') || 0);
      if (contentLength > 5 * 1024 * 1024) return res.status(413).json({ error: 'Audio clip exceeds 5MB limit.' });

      const arrayBuf = await upstream.arrayBuffer();
      if (!hasValidAudioMagicBytes(arrayBuf)) {
        return res.status(400).json({ error: 'Audio file failed format signature or size validation.' });
      }

      res.setHeader('Content-Type', contentType.startsWith('audio/') || contentType === 'application/octet-stream' ? contentType : 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.send(Buffer.from(arrayBuf));
    } catch (err) {
      return res.status(400).json({ error: err instanceof Error ? err.message : 'Audio proxy error' });
    }
  });
}
