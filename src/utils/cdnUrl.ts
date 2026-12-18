const GITHUB_OWNER_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/;
const GITHUB_REPO_RE = /^[a-zA-Z0-9._-]{1,100}$/;
const ALLOWED_AUDIO_HOSTS = new Set(['cdn.jsdelivr.net', 'objects.githubusercontent.com', 'switchesdb.com']);
const AUDIO_EXT_RE = /\.(wav|mp3|ogg|flac)$/i;

function rewriteGitHubRawPath(parts: string[]): string | null {
  if (parts.length < 4) return null;
  const [owner, repo, ...rest] = parts;
  if (!GITHUB_OWNER_RE.test(owner) || !GITHUB_REPO_RE.test(repo)) return null;

  let branch = rest[0];
  let fileParts = rest.slice(1);
  if (rest[0] === 'refs' && (rest[1] === 'heads' || rest[1] === 'tags') && rest.length >= 4) {
    branch = rest[2];
    fileParts = rest.slice(3);
  }
  if (!branch || fileParts.length === 0) return null;
  return `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${branch}/${fileParts.join('/')}`;
}

/**
 * Rewrites raw.githubusercontent.com (or github.com/.../raw/...) URLs
 * to jsDelivr CDN URLs so clients and servers never hit raw GitHub directly.
 */
export function toCdnUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return trimmed;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return trimmed;
  }

  const host = parsed.hostname.replace(/\.+$/, '').toLowerCase();
  if (host === 'cdn.jsdelivr.net') return parsed.toString();

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (host === 'raw.githubusercontent.com') {
    const rewritten = rewriteGitHubRawPath(segments);
    return rewritten ? `${rewritten}${parsed.search}` : trimmed;
  }

  if (host === 'github.com' && segments.length >= 5 && segments[2] === 'raw') {
    const rewritten = rewriteGitHubRawPath([segments[0], segments[1], ...segments.slice(3)]);
    return rewritten ? `${rewritten}${parsed.search}` : trimmed;
  }

  return trimmed;
}

export function buildJsDelivrFileUrl(ownerRepo: string, branch: string, filePath: string): string {
  const encodedPath = filePath
    .split('/')
    .filter((seg) => Boolean(seg) && seg !== '.' && seg !== '..')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return `https://cdn.jsdelivr.net/gh/${ownerRepo}@${branch}/${encodedPath}`;
}

export function unwrapProxyToCdnUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith('/api/audio-proxy?')) {
    try {
      const parsed = new URL(url, 'https://switchlab.local');
      const inner = parsed.searchParams.get('url');
      if (inner) return toCdnUrl(inner);
    } catch {
      return url;
    }
  }
  return toCdnUrl(url);
}

export function safeExternalHttpUrl(url: string): string | undefined {
  if (!url || url.length > 2048 || /[\u0000-\u001f\u007f]/.test(url)) return undefined;
  try {
    const parsed = new URL(url.trim());
    if (parsed.username || parsed.password) return undefined;
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function isSafeManifestAudioPath(sampleFileName: string, manifestUrl: URL, resolvedAudioUrl: URL): boolean {
  if (
    !sampleFileName ||
    sampleFileName.length > 200 ||
    sampleFileName.startsWith('//') ||
    sampleFileName.startsWith('/') ||
    sampleFileName.includes('\\') ||
    sampleFileName.includes('://') ||
    /[?#\u0000-\u001f\u007f]/.test(sampleFileName) ||
    /(?:^|\/)\.\.(?:\/|$)/.test(sampleFileName)
  ) {
    return false;
  }
  if (resolvedAudioUrl.origin !== manifestUrl.origin) return false;
  if (manifestUrl.hostname === 'cdn.jsdelivr.net') {
    const manifestPrefix = manifestUrl.pathname.split('/').slice(0, 4).join('/');
    if (!manifestPrefix.startsWith('/gh/') || !resolvedAudioUrl.pathname.startsWith(`${manifestPrefix}/`)) {
      return false;
    }
  }
  return AUDIO_EXT_RE.test(resolvedAudioUrl.pathname);
}

export function isAllowedCdnAudioUrl(rawUrl: string): boolean {
  if (!rawUrl || rawUrl.length > 2048) return false;
  if (rawUrl.startsWith('/api/audio-proxy?')) {
    const unwrapped = unwrapProxyToCdnUrl(rawUrl);
    if (unwrapped === rawUrl) return false;
    return isAllowedCdnAudioUrl(unwrapped);
  }
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;
    if (parsed.port && parsed.port !== '443') return false;
    const host = parsed.hostname.replace(/\.+$/, '').toLowerCase();
    if (!ALLOWED_AUDIO_HOSTS.has(host)) return false;
    return AUDIO_EXT_RE.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function hasValidAudioMagicBytes(input: ArrayBuffer | Uint8Array): boolean {
  const byteLength = input.byteLength;
  if (byteLength < 12 || byteLength > 5 * 1024 * 1024) return false;
  const b = input instanceof Uint8Array ? input.subarray(0, 12) : new Uint8Array(input, 0, 12);
  return (
    (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46) || // RIFF/WAV
    (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || // ID3 MP3
    (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) || // MPEG sync frame
    (b[0] === 0x4f && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53) || // OggS
    (b[0] === 0x66 && b[1] === 0x4c && b[2] === 0x61 && b[3] === 0x43) // fLaC
  );
}

export async function readResponseBytesWithLimit(res: Response, maxBytes: number): Promise<Uint8Array> {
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
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error(`Payload exceeds ${Math.round(maxBytes / 1024)}KB limit.`);
      }
      chunks.push(value);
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
