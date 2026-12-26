import { Router } from 'express';
import {
  addLiveClass,
  changeLiveClass,
  deleteLiveClass,
  listLiveClasses,
} from '../controllers/liveClassController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// An instructor's own live classes.
export function createLiveClassRouter() {
  const router = Router();
  router.use(requireDatabase, requireAuth, requireRole('instructor'));

  router.route('/').get(asyncHandler(listLiveClasses)).post(asyncHandler(addLiveClass));
  router.route('/:id').put(asyncHandler(changeLiveClass)).delete(asyncHandler(deleteLiveClass));

  return router;
}
