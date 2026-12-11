import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import express from 'express';
import { errorHandler, notFound } from './errors.js';
import { requireAdmin, requireCsrf, requireOrigin, sessionMiddleware } from './security/sessions.js';
import { authRoutes } from './routes/auth.js';
import { catalogRoutes } from './routes/catalog.js';
import { fileRoutes } from './routes/files.js';
import { adminAccountRoutes } from './routes/adminAccounts.js';
import { adminStructureRoutes } from './routes/adminStructure.js';
import { adminBookRoutes } from './routes/adminBooks.js';
import { adminSettingsRoutes } from './routes/adminSettings.js';

function cookies(request, response, next) {
  request.cookies = {};
  for (const part of (request.get('cookie') || '').split(';')) {
    const at = part.indexOf('=');
    if (at < 1) continue;
    const name = part.slice(0, at).trim();
    try { request.cookies[name] = decodeURIComponent(part.slice(at + 1).trim()); } catch { /* ignore a malformed cookie */ }
  }
  next();
}

function securityHeaders(request, response, next) {
  response.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    'Cross-Origin-Resource-Policy': 'same-origin'
  });
  next();
}

export function createApp({ pool, config }) {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);
  app.use(securityHeaders);

  const api = express.Router();
  api.use(cookies);
  api.use(express.json({ limit: '2mb' }));
  api.use(sessionMiddleware(pool, config));
  api.use(requireOrigin(config));
  api.use(requireCsrf);
  api.get('/health', async (request, response) => { await pool.query('SELECT 1'); response.json({ ok: true }); });
  api.use('/auth', authRoutes({ pool, config }));
  api.use('/files', fileRoutes({ pool, config }));
  api.use('/admin', requireAdmin);
  api.use('/admin', adminAccountRoutes({ pool, config }));
  api.use('/admin', adminStructureRoutes({ pool, config }));
  api.use('/admin', adminBookRoutes({ pool, config }));
  api.use('/admin', adminSettingsRoutes({ pool, config }));
  api.use('/', catalogRoutes({ pool, config }));
  api.use((request, response, next) => next(notFound('No such API endpoint.')));
  app.use('/api', api);

  // The built frontend (npm run build), when this server also serves the site. Book page pictures are never
  // served from here: the reader gets them through /api/files, which checks the account's access.
  if (config.serveFrontend && existsSync(resolve(config.distDir, 'index.html'))) {
    app.use('/Maxford', (request, response, next) => /^\/books\/[^/]+\/p\d{3}\.jpg(\.enc)?$/i.test(request.path) ? next(notFound()) : next());
    app.use('/Maxford', express.static(config.distDir, { index: 'index.html', fallthrough: true }));
    app.get('/', (request, response) => response.redirect('/Maxford/'));
  }
  app.use(errorHandler);
  return app;
}
