import { Router } from 'express';
import { clientProfile, instructorProfile, savePhoto, studentProfile } from '../controllers/profileController.js';
import { limitRequests } from '../middleware/limitRequests.js';
import { readPhoto } from '../middleware/readPhoto.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// The address of each profile is the role that may use it.
const PROFILES = { student: studentProfile, instructor: instructorProfile, client: clientProfile };

export function createProfileRouter({ photoLimit = 20 } = {}) {
  const router = Router();
  router.use(requireDatabase, requireAuth);

  // One photo per person, so every role uses this route.
  router.put('/photo', limitRequests(photoLimit), readPhoto, asyncHandler(savePhoto));

  for (const [role, { get, save }] of Object.entries(PROFILES)) {
    router.route(`/${role}`).all(requireRole(role)).get(asyncHandler(get)).put(asyncHandler(save));
  }

  return router;
}
