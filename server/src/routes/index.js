import { Router } from 'express';
import { isDatabaseConnected } from '../config/db.js';
import { createAuthRouter } from './auth.js';

export function createRoutes(options) {
  const router = Router();

  router.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      database: isDatabaseConnected() ? 'connected' : 'disconnected',
    });
  });

  router.use('/auth', createAuthRouter(options));

  // Each story adds its own router here.

  return router;
}
