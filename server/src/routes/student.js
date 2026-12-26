import { Router } from 'express';
import {
  addToWishlist,
  listWishlist,
  openCourseState,
  removeFromWishlist,
} from '../controllers/wishlistController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Everything that belongs to one student.
export function createStudentRouter() {
  const router = Router();
  router.use(requireDatabase, requireAuth, requireRole('student'));

  router.get('/courses/:id/state', asyncHandler(openCourseState));
  router.get('/wishlist', asyncHandler(listWishlist));
  router.route('/wishlist/:id').put(asyncHandler(addToWishlist)).delete(asyncHandler(removeFromWishlist));

  return router;
}
