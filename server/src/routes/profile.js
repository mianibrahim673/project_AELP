import { Router } from 'express';
import { getInstructorProfile, saveInstructorProfile, savePhoto } from '../controllers/profileController.js';
import { limitRequests } from '../middleware/limitRequests.js';
import { readPhoto } from '../middleware/readPhoto.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createProfileRouter({ photoLimit = 20 } = {}) {
  const router = Router();
  router.use(requireDatabase, requireAuth);

  // One photo per person, so every role uses this route.
  router.put('/photo', limitRequests(photoLimit), readPhoto, asyncHandler(savePhoto));

  router
    .route('/instructor')
    .all(requireRole('instructor'))
    .get(asyncHandler(getInstructorProfile))
    .put(asyncHandler(saveInstructorProfile));

  return router;
}
