import type { Express, Request } from 'express';

const SEO_PATHS = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/repository', changefreq: 'weekly', priority: '0.9' },
  { path: '/compare', changefreq: 'weekly', priority: '0.85' },
  { path: '/playground', changefreq: 'weekly', priority: '0.85' },
  { path: '/quiz', changefreq: 'weekly', priority: '0.85' },
  { path: '/wiki', changefreq: 'weekly', priority: '0.9' },
  { path: '/sources', changefreq: 'monthly', priority: '0.65' },
];

const TRUSTED_HOST_SUFFIXES = ['.run.app', '.pages.dev', '.workers.dev', '.web.app', '.firebaseapp.com'];

const HOSTNAME_RE = /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;
let cachedAllowedRaw: string | null = null;
let cachedAllowedSet = new Set<string>();

export function normalizeAllowedSiteHost(entry: string): { host: string | null; normalized: boolean } {
  const trimmed = entry.trim();
  if (!trimmed) return { host: null, normalized: false };
  let cleaned = trimmed;
  let normalized = false;

  if (/^https?:\/\//i.test(cleaned)) {
    cleaned = cleaned.replace(/^https?:\/\//i, '');
    normalized = true;
  } else if (/^[a-z][a-z0-9+.-]*:\/\//i.test(cleaned)) {
    return { host: null, normalized: false };
  }

  const slashIdx = cleaned.search(/[/?#]/);
  if (slashIdx >= 0) {
    cleaned = cleaned.slice(0, slashIdx);
    normalized = true;
  }
  if (/:\d{1,5}$/.test(cleaned)) {
    cleaned = cleaned.replace(/:\d{1,5}$/, '');
    normalized = true;
  }
  const withoutDots = cleaned.replace(/\.+$/, '');
  if (withoutDots !== cleaned) normalized = true;
  const host = withoutDots.toLowerCase();
  if (host !== trimmed.toLowerCase()) normalized = true;

  if (!host || host.includes('..') || !HOSTNAME_RE.test(host)) {
    return { host: null, normalized: false };
  }
  return { host, normalized };
}

function getAllowedSiteHostSet(): Set<string> {
  const raw = process.env.ALLOWED_SITE_HOSTS || '';
  if (raw === cachedAllowedRaw) return cachedAllowedSet;
  const set = new Set<string>();
  const invalid: string[] = [];
  const adjusted: string[] = [];
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const { host, normalized } = normalizeAllowedSiteHost(trimmed);
    if (!host) {
      invalid.push(trimmed);
      continue;
    }
    set.add(host);
    if (normalized) adjusted.push(`${trimmed} -> ${host}`);
  }
  if (process.env.NODE_ENV !== 'production') {
    if (adjusted.length > 0) {
      console.warn(`[seo] Normalized ALLOWED_SITE_HOSTS entries: ${adjusted.join(', ')}`);
    }
    if (invalid.length > 0) {
      console.warn(`[seo] Ignored invalid ALLOWED_SITE_HOSTS entries: ${invalid.join(', ')}`);
    }
  }
  cachedAllowedRaw = raw;
  cachedAllowedSet = set;
  return set;
}

export function isTrustedOriginHost(hostWithPort: string): boolean {
  const hostname = hostWithPort.split(':')[0].replace(/\.+$/, '').toLowerCase();
  if (!hostname) return false;
  if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
  if (TRUSTED_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) return true;
  return getAllowedSiteHostSet().has(hostname);
}

function escapeXmlAttr(value: string): string {
  return value.replace(/[&<>"']/g, (ch) =>
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
  );
}

export function resolveSiteOrigin(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // fall back to validated request host
    }
  }
  const rawHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  if (!/^[a-z0-9.-]+(:\d{1,5})?$/i.test(rawHost) || !isTrustedOriginHost(rawHost)) {
    return '';
  }
  const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim().toLowerCase();
  const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';
  return `${proto}://${rawHost}`;
}

export function injectAbsoluteSeoUrls(html: string, origin: string, reqPath: string): string {
  if (!origin) return html;
  const cleanPath = SEO_PATHS.some((p) => p.path === reqPath) ? reqPath : '/';
  const pageUrl = escapeXmlAttr(`${origin}${cleanPath}`);
  const ogImageUrl = escapeXmlAttr(`${origin}/og-card.jpg`);
  return html
    .replace('</head>', `  <link rel="canonical" href="${pageUrl}" />\n  </head>`)
    .replace('<meta property="og:url" content="/" />', `<meta property="og:url" content="${pageUrl}" />`)
    .replace('<meta property="og:image" content="/og-card.jpg" />', `<meta property="og:image" content="${ogImageUrl}" />`)
    .replace('<meta name="twitter:image" content="/og-card.jpg" />', `<meta name="twitter:image" content="${ogImageUrl}" />`);
}

export function registerSeoRoutes(app: Express): void {
  app.get('/sitemap.xml', (req, res) => {
    const origin = escapeXmlAttr(resolveSiteOrigin(req));
    const urls = SEO_PATHS.map(
      ({ path: p, changefreq, priority }) =>
        `  <url>\n    <loc>${origin}${p}</loc>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
    ).join('\n');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  });

  app.get('/robots.txt', (req, res) => {
    const origin = resolveSiteOrigin(req);
    const sitemapLine = origin ? `Sitemap: ${origin}/sitemap.xml` : 'Sitemap: /sitemap.xml';
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(`User-agent: *\nAllow: /\nDisallow: /api/\n\n${sitemapLine}\n`);
  });
}
