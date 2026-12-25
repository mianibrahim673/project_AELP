import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { SECURITY_HEADERS, TRUSTED_PROXIES } from './config/security.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { createRoutes } from './routes/index.js';
import { serveWebsite } from './services/website.js';

// websiteFolder: the built website, or nothing when this server only answers the API.
export function createApp({ websiteFolder, ...options } = {}) {
  const app = express();
  const isLive = process.env.NODE_ENV === 'production';

  if (isLive) {
    app.set('trust proxy', TRUSTED_PROXIES);
    app.use(helmet(SECURITY_HEADERS));
  }

  // credentials lets the website send the login cookie. It needs one exact origin, never *.
  // The live website has the same address as the API, so there no other origin is allowed.
  const origin = process.env.WEB_URL || (isLive ? false : 'http://localhost:5173');
  app.use(cors({ origin, credentials: true }));
  app.use(express.json());
  app.use(cookieParser());

  app.use('/api', createRoutes(options), notFound);
  if (websiteFolder) app.use(serveWebsite(websiteFolder));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
