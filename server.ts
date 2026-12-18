import fs from 'fs';
import http from 'http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { loadStaticSnapshotIntoCatalog } from './server/catalog.ts';
import { registerApiRoutes } from './server/routes.ts';
import { injectAbsoluteSeoUrls, registerSeoRoutes, resolveSiteOrigin } from './server/seo.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PRODUCTION_CSP =
  "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com https://cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob: https://cdn.jsdelivr.net https://objects.githubusercontent.com https://switchesdb.com; connect-src 'self' https://cloudflareinsights.com https://cdn.jsdelivr.net https://data.jsdelivr.net https://switchesdb.com https://objects.githubusercontent.com; object-src 'none'; base-uri 'self'; form-action 'self'";

const COMPRESSIBLE_EXT_MIME: Record<string, string> = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};
const MAX_STATIC_GZIP_CACHE = 48;
const staticGzipCache = new Map<string, { gzip: Buffer; mime: string }>();

function getCompressedStaticAsset(absPath: string): { gzip: Buffer; mime: string } | null {
  const ext = path.extname(absPath).toLowerCase();
  const mime = COMPRESSIBLE_EXT_MIME[ext];
  if (!mime) return null;
  const cached = staticGzipCache.get(absPath);
  if (cached) return cached;
  try {
    const stat = fs.statSync(absPath);
    if (!stat.isFile() || stat.size < 1024 || stat.size > 6 * 1024 * 1024) return null;
    const raw = fs.readFileSync(absPath);
    const gzip = zlib.gzipSync(raw, { level: 6 });
    if (staticGzipCache.size >= MAX_STATIC_GZIP_CACHE) {
      const oldest = staticGzipCache.keys().next().value;
      if (oldest !== undefined) staticGzipCache.delete(oldest);
    }
    const entry = { gzip, mime };
    staticGzipCache.set(absPath, entry);
    return entry;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const httpServer = http.createServer(app);
  httpServer.keepAliveTimeout = 65_000;
  httpServer.headersTimeout = 66_000;
  app.use(express.json({ limit: '64kb' }));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Content-Security-Policy', PRODUCTION_CSP);
      if (req.secure || req.get('x-forwarded-proto') === 'https') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      }
    }
    next();
  });

  app.get('/healthz', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  registerSeoRoutes(app);
  registerApiRoutes(app);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    const rawIndexHtml = fs.existsSync(indexHtmlPath) ? fs.readFileSync(indexHtmlPath, 'utf8') : '';

    app.use((req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path === '/' || req.path.startsWith('/api/')) {
        return next();
      }
      if (!/\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''))) {
        return next();
      }
      const rel = req.path.replace(/^\/+/, '');
      const resolved = path.resolve(distDir, rel);
      if (!resolved.startsWith(distDir + path.sep)) return next();
      const compressed = getCompressedStaticAsset(resolved);
      if (!compressed) return next();

      if (resolved.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (resolved.endsWith(`${path.sep}manifest.json`)) {
        res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      } else if (resolved.includes(`${path.sep}data${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=3600');
      }
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Type', compressed.mime);
      res.setHeader('Content-Encoding', 'gzip');
      return res.send(compressed.gzip);
    });

    app.use(
      express.static(distDir, {
        etag: true,
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (filePath.endsWith(`${path.sep}manifest.json`)) {
            res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
          } else if (filePath.includes(`${path.sep}data${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
          }
        },
      })
    );

    app.use(['/api', '/assets', '/data'], (_req, res) => {
      res.status(404).json({ error: 'Not found.' });
    });

    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      if (rawIndexHtml) {
        const origin = resolveSiteOrigin(req);
        const html = injectAbsoluteSeoUrls(rawIndexHtml, origin, req.path);
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        if (/\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''))) {
          res.setHeader('Content-Encoding', 'gzip');
          res.send(zlib.gzipSync(html, { level: 5 }));
          return;
        }
        res.send(html);
        return;
      }
      res.sendFile(indexHtmlPath);
    });
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`SwitchLab acoustic server listening on http://localhost:${port}`);
    loadStaticSnapshotIntoCatalog();
  });
}

startServer();
