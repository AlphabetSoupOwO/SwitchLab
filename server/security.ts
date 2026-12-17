import { toCdnUrl } from '../src/utils/cdnUrl.ts';
import { fetchRepoTreeRateLimitFree, type GitTreeEntry } from './treeFetcher.ts';

const ALLOWED_EXTERNAL_HOSTS = new Set([
  'github.com',
  'objects.githubusercontent.com',
  'cdn.jsdelivr.net',
  'data.jsdelivr.net',
  'switchesdb.com',
]);

const PRIVATE_IP_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^fe80:/i,
  /^f[cd][0-9a-f]{2}:/i,
  /^::ffff:/i,
  /^\d+$/,
  /^0x[0-9a-f]+$/i,
];

export type { GitTreeEntry };

export function validateExternalHttpsUrl(rawUrl: string): URL {
  if (!rawUrl || rawUrl.length > 2048) {
    throw new Error('URL exceeds maximum permitted length.');
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS URLs are permitted.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Embedded URL credentials are not permitted.');
  }
  if (parsed.port && parsed.port !== '443') {
    throw new Error('Non-standard ports are not permitted.');
  }
  const host = parsed.hostname.replace(/\.+$/, '').toLowerCase();
  if (PRIVATE_IP_PATTERNS.some((re) => re.test(host))) {
    throw new Error('Private or loopback addresses are blocked.');
  }
  if (!ALLOWED_EXTERNAL_HOSTS.has(host)) {
    throw new Error(`Host "${host}" is not in the public repository allowlist.`);
  }
  return parsed;
}

export function sanitizeText(value: unknown, maxLen = 120): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function slugifyId(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64);
}

export async function readBodyWithLimit(res: Response, maxBytes: number): Promise<Uint8Array> {
  const cl = Number(res.headers.get('content-length') || 0);
  if (cl > maxBytes) {
    throw new Error(`Upstream payload exceeded ${Math.round(maxBytes / 1024)}KB limit.`);
  }
  if (!res.body) {
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.byteLength > maxBytes) throw new Error(`Upstream payload exceeded ${Math.round(maxBytes / 1024)}KB limit.`);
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
          throw new Error(`Upstream payload exceeded ${Math.round(maxBytes / 1024)}KB limit.`);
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

export async function fetchResponseSafe(
  url: string,
  options: { accept?: string; timeoutMs?: number; maxRedirects?: number; userAgent?: string } = {}
): Promise<Response> {
  const {
    accept = 'text/plain,application/json',
    timeoutMs = 8000,
    maxRedirects = 3,
    userAgent = 'SwitchLab-Acoustic-Repository/1.0',
  } = options;

  let currentUrl = toCdnUrl(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    for (let hop = 0; hop <= maxRedirects; hop++) {
      const parsed = validateExternalHttpsUrl(currentUrl);
      const res = await fetch(parsed.toString(), {
        signal: controller.signal,
        redirect: 'manual',
        headers: { 'User-Agent': userAgent, Accept: accept },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        await res.body?.cancel().catch(() => {});
        if (!location || hop === maxRedirects) {
          throw new Error('Upstream exceeded safe redirect limit.');
        }
        currentUrl = toCdnUrl(new URL(location, parsed).toString());
        continue;
      }

      if (!res.ok) {
        await res.body?.cancel().catch(() => {});
        throw new Error(`HTTP ${res.status}`);
      }
      return res;
    }
    throw new Error('Upstream redirect loop blocked.');
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchBytesSafe(
  url: string,
  maxBytes = 5 * 1024 * 1024,
  accept = '*/*',
  timeoutMs = 8000,
  userAgent = 'SwitchLab-Acoustic-Repository/1.0'
): Promise<{ bytes: Uint8Array; contentType: string }> {
  const res = await fetchResponseSafe(url, { accept, timeoutMs, userAgent });
  const bytes = await readBodyWithLimit(res, maxBytes);
  return { bytes, contentType: res.headers.get('content-type') || '' };
}

export async function fetchTextSafe(
  url: string,
  accept = 'text/plain,application/json',
  timeoutMs = 8000,
  maxBytes = 8 * 1024 * 1024
): Promise<string> {
  const { bytes } = await fetchBytesSafe(url, maxBytes, accept, timeoutMs);
  return new TextDecoder('utf-8').decode(bytes);
}

export async function fetchJsonSafe(
  url: string,
  timeoutMs = 8000,
  maxBytes = 8 * 1024 * 1024
): Promise<unknown> {
  const text = await fetchTextSafe(url, 'application/json', timeoutMs, maxBytes);
  return JSON.parse(text);
}

export async function fetchRepoTree(ownerRepo: string): Promise<{ branch: string; tree: GitTreeEntry[] }> {
  return fetchRepoTreeRateLimitFree(ownerRepo, fetchTextSafe, fetchJsonSafe);
}
