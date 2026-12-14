import { toCdnUrl } from '../src/utils/cdnUrl.ts';
import { fetchRepoTreeRateLimitFree, type GitTreeEntry } from './treeFetcher.ts';

const ALLOWED_EXTERNAL_HOSTS = new Set([
  'github.com',
  'objects.githubusercontent.com',
  'cdn.jsdelivr.net',
  'data.jsdelivr.com',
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
];

export type { GitTreeEntry };

export function validateExternalHttpsUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS URLs are permitted.');
  }
  const host = parsed.hostname.toLowerCase();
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
  return value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function slugifyId(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64);
}

export async function fetchTextSafe(url: string, accept = 'text/plain,application/json', timeoutMs = 8000): Promise<string> {
  const safeUrl = toCdnUrl(url);
  validateExternalHttpsUrl(safeUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(safeUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'SwitchLab-Acoustic-Repository/1.0', Accept: accept },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (text.length > 8 * 1024 * 1024) throw new Error('Upstream payload exceeded 8MB limit.');
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJsonSafe(url: string, timeoutMs = 8000): Promise<unknown> {
  const text = await fetchTextSafe(url, 'application/json', timeoutMs);
  return JSON.parse(text);
}

export async function fetchRepoTree(ownerRepo: string): Promise<{ branch: string; tree: GitTreeEntry[] }> {
  return fetchRepoTreeRateLimitFree(ownerRepo, fetchTextSafe, fetchJsonSafe);
}
