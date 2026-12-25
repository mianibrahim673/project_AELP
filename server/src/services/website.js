import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { notFound } from '../middleware/errorHandler.js';

// The built website. "npm run build" in the main folder makes it.
export const WEBSITE_FOLDER = fileURLToPath(new URL('../../../web/dist', import.meta.url));

// Serves the website from the same address as the API. Only for the live site: in development
// Vite does this.
export function serveWebsite(folder) {
  const page = path.join(folder, 'index.html');
  if (!existsSync(page)) throw new Error(`The website is not built: ${page} is missing. Run "npm run build" first.`);

  const router = express.Router();
  // Vite puts a new name on every changed file here, so browsers may keep them.
  router.use(
    '/assets',
    express.static(path.join(folder, 'assets'), { index: false, redirect: false, immutable: true, maxAge: '1y' }),
    notFound,
  );
  router.use(express.static(folder, { index: false, redirect: false }));
  // Every other address is a page of the website, and React Router shows the right one. This file
  // names the current assets, so browsers must always ask for a new one.
  router.get('*', (req, res, next) => {
    if (path.extname(req.path)) return next();
    return res.sendFile(page, { cacheControl: false, headers: { 'Cache-Control': 'no-cache' } });
  });
  return router;
}
