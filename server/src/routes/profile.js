import { Router } from 'express';
import {
  clientProfile,
  freelancerProfile,
  instructorProfile,
  saveInstructorBackground,
  savePhoto,
  studentProfile,
} from '../controllers/profileController.js';
import { deleteProof, openProof, saveProof } from '../controllers/proofController.js';
import { limitRequests } from '../middleware/limitRequests.js';
import { readUpload } from '../middleware/readUpload.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// The address of each profile is the role that may use it.
const PROFILES = {
  student: studentProfile,
  instructor: instructorProfile,
  freelancer: freelancerProfile,
  client: clientProfile,
};

const readPhoto = readUpload({ types: ['image/jpeg', 'image/png'], megabytes: 2 });
const readProof = readUpload({ types: ['application/pdf', 'image/jpeg'], megabytes: 5 });

export function createProfileRouter({ photoLimit = 20, proofLimit = 30 } = {}) {
  const router = Router();
  router.use(requireDatabase, requireAuth);

  // One photo per person, so every role uses this route.
  router.put('/photo', limitRequests(photoLimit), readPhoto, asyncHandler(savePhoto));

  for (const [role, { get, save }] of Object.entries(PROFILES)) {
    router.route(`/${role}`).all(requireRole(role)).get(asyncHandler(get)).put(asyncHandler(save));
  }

  // Qualifications, experience and skills. Reading them is part of GET /instructor.
  router.put('/instructor/background', requireRole('instructor'), asyncHandler(saveInstructorBackground));

  router
    .route('/instructor/qualifications/:id/proof')
    .all(requireRole('instructor'))
    .get(asyncHandler(openProof))
    .put(limitRequests(proofLimit), readProof, asyncHandler(saveProof))
    .delete(asyncHandler(deleteProof));

  return router;
}
