import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { createRoutes } from './routes/index.js';

export function createApp(options) {
  const app = express();

  // credentials lets the website send the login cookie. It needs one exact origin, never *.
  app.use(cors({ origin: process.env.WEB_URL || 'http://localhost:5173', credentials: true }));
  app.use(express.json());
  app.use(cookieParser());

  app.use('/api', createRoutes(options));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
