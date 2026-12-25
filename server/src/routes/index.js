import { Router } from 'express';
import { isDatabaseConnected } from '../config/db.js';
import { storage } from '../services/storage.js';
import { createAuthRouter } from './auth.js';
import { createProfileRouter } from './profile.js';

export function createRoutes(options) {
  const router = Router();

  router.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      database: isDatabaseConnected() ? 'connected' : 'disconnected',
    });
  });

  router.use('/auth', createAuthRouter(options));
  router.use('/profile', createProfileRouter(options));
  router.use('/files', storage.router());

  // Each story adds its own router here.

  return router;
}
