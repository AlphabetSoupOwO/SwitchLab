const GITHUB_OWNER_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/;
const GITHUB_REPO_RE = /^[a-zA-Z0-9._-]{1,100}$/;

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

  const host = parsed.hostname.toLowerCase();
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
    .filter(Boolean)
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
  if (!url) return undefined;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function hasValidAudioMagicBytes(bytes: ArrayBuffer): boolean {
  if (bytes.byteLength < 12 || bytes.byteLength > 5 * 1024 * 1024) return false;
  const b = new Uint8Array(bytes, 0, 12);
  return (
    (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46) || // RIFF/WAV
    (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || // ID3 MP3
    (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) || // MPEG sync frame
    (b[0] === 0x4f && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53) || // OggS
    (b[0] === 0x66 && b[1] === 0x4c && b[2] === 0x61 && b[3] === 0x43) // fLaC
  );
}
