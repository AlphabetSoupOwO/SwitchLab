import fs from 'fs';
import http from 'http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { loadStaticSnapshotIntoCatalog } from './server/catalog.ts';
import { registerApiRoutes } from './server/routes.ts';
import { injectAbsoluteSeoUrls, registerSeoRoutes, resolveSiteOrigin } from './server/seo.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PRODUCTION_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob: https://cdn.jsdelivr.net https://objects.githubusercontent.com https://switchesdb.com; connect-src 'self' https://cdn.jsdelivr.net https://data.jsdelivr.net https://switchesdb.com https://objects.githubusercontent.com; object-src 'none'; base-uri 'self'; form-action 'self'";

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const httpServer = http.createServer(app);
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
            res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      if (rawIndexHtml) {
        const origin = resolveSiteOrigin(req);
        res.type('html').send(injectAbsoluteSeoUrls(rawIndexHtml, origin, req.path));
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
