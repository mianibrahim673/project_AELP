import cors from 'cors';
import express from 'express';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { createRoutes } from './routes/index.js';

export function createApp(options) {
  const app = express();

  app.use(cors({ origin: process.env.WEB_URL || 'http://localhost:5173' }));
  app.use(express.json());

  app.use('/api', createRoutes(options));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
