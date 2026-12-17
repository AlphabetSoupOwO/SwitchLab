import crypto from 'crypto';
import zlib from 'zlib';
import type { NextFunction, Request, Response } from 'express';
import { hasValidAudioMagicBytes } from '../src/utils/cdnUrl.ts';
import { getSnapshotBuiltAt, scrapeSources, switchCatalog } from './catalog.ts';
import { fetchBytesSafe } from './security.ts';

const SAFE_AUDIO_CONTENT_TYPES = new Set([
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/flac',
  'audio/x-flac',
]);

function detectAudioMimeFromBytes(b: Uint8Array): string {
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46) return 'audio/wav';
  if (b[0] === 0x4f && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53) return 'audio/ogg';
  if (b[0] === 0x66 && b[1] === 0x4c && b[2] === 0x61 && b[3] === 0x43) return 'audio/flac';
  return 'audio/mpeg';
}

interface CatalogPayload {
  json: string;
  gzip: Buffer;
  etag: string;
}

let catalogVersion = 0;
let cachedVersion = -1;
let cachedSize = -1;
let cachedCatalog: CatalogPayload | null = null;

export function invalidateCatalogCache() {
  catalogVersion += 1;
  cachedSize = -1;
  cachedCatalog = null;
}

export function getCatalogSnapshotPayload(): CatalogPayload {
  const currentSize = switchCatalog.size;
  if (cachedCatalog && cachedVersion === catalogVersion && cachedSize === currentSize) {
    return cachedCatalog;
  }
  const json = JSON.stringify({
    switches: Array.from(switchCatalog.values()),
    sources: scrapeSources,
    totalCount: currentSize,
    builtAt: getSnapshotBuiltAt(),
  });
  const gzip = zlib.gzipSync(json, { level: 6 });
  const etag = `"${crypto.createHash('sha1').update(json).digest('hex').slice(0, 16)}"`;
  cachedCatalog = { json, gzip, etag };
  cachedVersion = catalogVersion;
  cachedSize = currentSize;
  return cachedCatalog;
}

export function createRateLimiter(maxRequests: number, windowMs: number) {
  const MAX_RATE_KEYS = 10_000;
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
      if (!entry && hits.size >= MAX_RATE_KEYS) {
        const oldest = hits.keys().next().value;
        if (oldest !== undefined) hits.delete(oldest);
      }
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

export interface CachedAudioResult {
  buffer: Buffer;
  contentType: string;
  etag: string;
}

const MAX_PROXY_CACHE_ENTRIES = 48;
const MAX_PROXY_ENTRY_BYTES = 1.5 * 1024 * 1024;
const PROXY_CACHE_TTL_MS = 10 * 60 * 1000;

const audioProxyCache = new Map<string, CachedAudioResult & { expiresAt: number }>();
const inFlightAudioFetches = new Map<string, Promise<CachedAudioResult>>();

export async function fetchAudioProxyCached(targetUrl: string): Promise<CachedAudioResult> {
  const now = Date.now();
  const cached = audioProxyCache.get(targetUrl);
  if (cached && cached.expiresAt > now) {
    audioProxyCache.delete(targetUrl);
    audioProxyCache.set(targetUrl, cached);
    return { buffer: cached.buffer, contentType: cached.contentType, etag: cached.etag };
  }
  if (cached) audioProxyCache.delete(targetUrl);

  const pending = inFlightAudioFetches.get(targetUrl);
  if (pending) return pending;

  const job = (async (): Promise<CachedAudioResult> => {
    const { bytes, contentType } = await fetchBytesSafe(
      targetUrl,
      5 * 1024 * 1024,
      'audio/*',
      8000,
      'SwitchLab-Audio-Proxy/1.0'
    );
    if (!hasValidAudioMagicBytes(bytes)) {
      throw new Error('Audio file failed format signature or size validation.');
    }
    const normalizedType = contentType.split(';')[0].trim().toLowerCase();
    const safeContentType = SAFE_AUDIO_CONTENT_TYPES.has(normalizedType) ? normalizedType : detectAudioMimeFromBytes(bytes);
    const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const etag = `"${crypto.createHash('sha1').update(buffer).digest('hex').slice(0, 16)}"`;

    if (buffer.byteLength <= MAX_PROXY_ENTRY_BYTES) {
      if (audioProxyCache.size >= MAX_PROXY_CACHE_ENTRIES) {
        const oldest = audioProxyCache.keys().next().value;
        if (oldest !== undefined) audioProxyCache.delete(oldest);
      }
      audioProxyCache.set(targetUrl, {
        buffer,
        contentType: safeContentType,
        etag,
        expiresAt: Date.now() + PROXY_CACHE_TTL_MS,
      });
    }
    return { buffer, contentType: safeContentType, etag };
  })().finally(() => {
    inFlightAudioFetches.delete(targetUrl);
  });

  inFlightAudioFetches.set(targetUrl, job);
  return job;
}
