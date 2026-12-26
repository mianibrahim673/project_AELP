import { Router } from 'express';
import { openEarnings } from '../controllers/earningsController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// What an instructor has earned with courses.
export function createEarningsRouter() {
  const router = Router();
  router.use(requireDatabase, requireAuth, requireRole('instructor'));

  router.get('/', asyncHandler(openEarnings));

  return router;
}
