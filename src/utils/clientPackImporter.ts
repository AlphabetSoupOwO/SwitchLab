import { analyzeSwitchAudioBuffer } from '../audio/audioBufferAnalyzer';
import { generateForceCurve } from '../data/switchHelpers';
import type { SwitchProfile } from '../types/switch';
import { inferAcousticSignature, inferEstimatedPrice, inferHardwareSpecs, inferMountPins, inferSoundProfile, inferSpringSpec, inferSwitchType, pickVisualColors } from '../../server/inference';
import { hasValidAudioMagicBytes, toCdnUrl } from './cdnUrl';
import { buildAutonomousDescription, computeDerivedRatings } from './switchProfiler';

const ALLOWED_HOSTS = new Set(['cdn.jsdelivr.net', 'github.com', 'data.jsdelivr.net', 'switchesdb.com', 'objects.githubusercontent.com']);
const BLOCKED_HOST_RE = /^(localhost|127\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.|192\.168\.|169\.254\.|0\.0\.0\.0|::1|fe80:|f[cd][0-9a-f]{2}:|::ffff:|\d+$|0x[0-9a-f]+$)/i;
const AUDIO_EXT_RE = /\.(wav|mp3|ogg|flac)$/i;

function sanitizeLabel(input: unknown, maxLen = 60): string {
  return typeof input === 'string' ? input.replace(/[<>\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen) : '';
}

function slugify(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'custom-pack';
}

function assertSafeHttpsUrl(rawUrl: string): URL {
  let parsed: URL;
  try { parsed = new URL(rawUrl); } catch { throw new Error('Invalid URL format.'); }
  if (parsed.protocol !== 'https:') throw new Error('Only HTTPS URLs are permitted.');
  if (parsed.username || parsed.password) throw new Error('Embedded URL credentials are not permitted.');
  if (parsed.port && parsed.port !== '443') throw new Error('Non-standard ports are not permitted.');
  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_HOST_RE.test(host) || !ALLOWED_HOSTS.has(host)) {
    throw new Error(`Host "${host}" is not in the public CDN allowlist.`);
  }
  return parsed;
}

async function readResponseBytesWithLimit(res: Response, maxBytes: number): Promise<Uint8Array> {
  const len = Number(res.headers.get('content-length') || 0);
  if (len > maxBytes) throw new Error(`Payload exceeds ${Math.round(maxBytes / 1024)}KB limit.`);
  if (!res.body) {
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.byteLength > maxBytes) throw new Error(`Payload exceeds ${Math.round(maxBytes / 1024)}KB limit.`);
    return buf;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          throw new Error(`Payload exceeds ${Math.round(maxBytes / 1024)}KB limit.`);
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  return merged;
}

async function decodeRemoteAudio(audioUrl: string, baseSwitch: SwitchProfile): Promise<Partial<SwitchProfile> | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(audioUrl, {
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    if (!res.ok) return null;
    if (res.url) assertSafeHttpsUrl(res.url);
    const bytesUint = await readResponseBytesWithLimit(res, 5 * 1024 * 1024);
    const bytes = bytesUint.buffer.slice(bytesUint.byteOffset, bytesUint.byteOffset + bytesUint.byteLength) as ArrayBuffer;
    if (!hasValidAudioMagicBytes(bytes)) return null;
    const OfflineCtx = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
    if (!OfflineCtx) return null;
    const decoded = await new OfflineCtx(1, 44100, 44100).decodeAudioData(bytes);
    if (decoded.duration > 12) return null;
    return analyzeSwitchAudioBuffer(baseSwitch, decoded);
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function importSoundPackClient(manifestUrlRaw: string, customNameRaw: string): Promise<SwitchProfile> {
  const cdnUrl = toCdnUrl(manifestUrlRaw.trim());
  const parsedUrl = assertSafeHttpsUrl(cdnUrl);
  if (!parsedUrl.pathname.endsWith('.json')) {
    throw new Error('Manifest URL must point to a .json soundpack configuration file.');
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  let rawParsed: unknown;
  try {
    const res = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`Manifest returned HTTP ${res.status}`);
    if (res.url) assertSafeHttpsUrl(res.url);
    const bytes = await readResponseBytesWithLimit(res, 2 * 1024 * 1024);
    rawParsed = JSON.parse(new TextDecoder('utf-8').decode(bytes));
  } finally {
    window.clearTimeout(timer);
  }

  if (!rawParsed || typeof rawParsed !== 'object' || Array.isArray(rawParsed)) {
    throw new Error('Sound-pack manifest must be a valid JSON object.');
  }
  const json = rawParsed as Record<string, unknown>;
  const packTitle = sanitizeLabel(customNameRaw, 60) || sanitizeLabel(json.name, 60) || 'Imported Switch Pack';
  const definesRaw = json.defines || json.definitions || json.defs;
  const definesObj = definesRaw && typeof definesRaw === 'object' && !Array.isArray(definesRaw)
    ? (definesRaw as Record<string, unknown>)
    : null;

  let sampleFileName = typeof json.sound === 'string' ? sanitizeLabel(json.sound, 200) : '';
  if (!sampleFileName && definesObj) {
    const entries = Object.entries(definesObj).slice(0, 250);
    for (const [k, v] of entries) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (typeof v === 'string' && AUDIO_EXT_RE.test(v.trim())) {
        sampleFileName = sanitizeLabel(v, 200);
        break;
      }
    }
  }
  if (!sampleFileName || sampleFileName.startsWith('//') || sampleFileName.includes('\\') || !AUDIO_EXT_RE.test(sampleFileName)) {
    throw new Error('No valid .wav, .mp3, .ogg, or .flac audio entry found in manifest.');
  }

  const resolvedAudioUrl = toCdnUrl(new URL(sampleFileName, parsedUrl).toString());
  const audioParsed = assertSafeHttpsUrl(resolvedAudioUrl);
  if (!AUDIO_EXT_RE.test(audioParsed.pathname)) {
    throw new Error('Resolved audio path must use a supported audio extension.');
  }

  const type = inferSwitchType('', packTitle);
  const specs = inferHardwareSpecs(packTitle, type);
  const sig = inferAcousticSignature(type, specs.bottomOutForce, packTitle, specs);
  const nowIso = new Date().toISOString();
  const brand = packTitle.split(' ')[0] || 'Imported';

  const baseSwitch: SwitchProfile = {
    id: `imported-${slugify(packTitle)}`,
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
    audioAnalyzed: false,
    pricePerSwitchUsd: inferEstimatedPrice(packTitle, brand, specs.stemMaterial, specs.bottomHousing),
    providers: [
      {
        providerId: 'mechvibes-pack',
        providerName: 'Imported Pack Audio',
        micSetup: `Remote Pack Stream · ${sanitizeLabel(sampleFileName, 32)}`,
        boardContext: 'Custom Public Repository Pack',
        audioUrl: resolvedAudioUrl,
        sourceUrl: parsedUrl.toString(),
        scrapedAt: nowIso,
        isVerifiedLive: true,
      },
      {
        providerId: 'switchlab-dsp',
        providerName: 'SwitchLab Physical DSP',
        micSetup: 'Phase-Isolated Physical Acoustic Model · 48kHz',
        boardContext: 'Normalized Reference Rig · Zero Room Bleed',
        sourceUrl: parsedUrl.toString(),
        scrapedAt: nowIso,
        isVerifiedLive: true,
      },
    ],
    sourceOrigin: 'imported',
    scrapedMetadata: {
      sourceRepos: [{ sourceId: 'imported', sourceName: 'Custom Sound Pack Manifest', repoUrl: parsedUrl.toString(), filePath: sampleFileName, scrapedAt: nowIso }],
      audioPackAssets: {
        packName: packTitle,
        totalFiles: definesObj ? Math.min(250, Object.keys(definesObj).length) : 1,
        sampleFilenames: [sampleFileName],
        formatSummary: sampleFileName.split('.').pop()?.toUpperCase() || 'AUDIO',
      },
    },
  };

  const analyzedPatch = await decodeRemoteAudio(resolvedAudioUrl, baseSwitch);
  const merged = analyzedPatch ? { ...baseSwitch, ...analyzedPatch } : baseSwitch;
  return {
    ...merged,
    ratings: merged.ratings || computeDerivedRatings(merged, analyzedPatch ? 'audio-waveform' : undefined),
    description: merged.description || buildAutonomousDescription(merged),
  };
}
