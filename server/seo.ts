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

function isTrustedOriginHost(hostWithPort: string): boolean {
  const hostname = hostWithPort.split(':')[0].toLowerCase();
  if (!hostname) return false;
  if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
  if (TRUSTED_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) return true;
  const extra = (process.env.ALLOWED_SITE_HOSTS || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  return extra.includes(hostname);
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
