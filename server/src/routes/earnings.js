import { Router } from 'express';
import { openEarnings } from '../controllers/earningsController.js';
import { listRecords } from '../controllers/recordController.js';
import { addWithdrawal, openWithdrawals } from '../controllers/withdrawalController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// What an instructor has earned with courses, and what they take out.
export function createEarningsRouter() {
  const router = Router();
  router.use(requireDatabase, requireAuth, requireRole('instructor'));

  router.get('/', asyncHandler(openEarnings));
  router.get('/records', asyncHandler(listRecords));
  router.route('/withdrawals').get(asyncHandler(openWithdrawals)).post(asyncHandler(addWithdrawal));

  return router;
}
