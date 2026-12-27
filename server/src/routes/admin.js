import { Router } from 'express';
import {
  addCategory,
  changeCategory,
  deleteCategory,
  listCategories,
} from '../controllers/categoryController.js';
import { approve, listRefunds, openAdminRefund, refuse } from '../controllers/refundController.js';
import {
  approveReview,
  downloadReviewFile,
  listReviews,
  openReview,
  playReviewVideo,
  refuseReview,
} from '../controllers/reviewController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Everything here is only for admins.
export function createAdminRouter() {
  const router = Router();
  router.use(requireDatabase, requireAuth, requireRole('admin'));

  router.route('/categories').get(asyncHandler(listCategories)).post(asyncHandler(addCategory));
  router.route('/categories/:id').put(asyncHandler(changeCategory)).delete(asyncHandler(deleteCategory));

  router.get('/reviews', asyncHandler(listReviews));
  router.get('/reviews/:id', asyncHandler(openReview));
  router.post('/reviews/:id/approve', asyncHandler(approveReview));
  router.post('/reviews/:id/refuse', asyncHandler(refuseReview));
  router.get('/reviews/:id/lessons/:lessonId/video', asyncHandler(playReviewVideo));
  router.get('/reviews/:id/resources/:resourceId/file', asyncHandler(downloadReviewFile));

  router.get('/refunds', asyncHandler(listRefunds));
  router.get('/refunds/:id', asyncHandler(openAdminRefund));
  router.post('/refunds/:id/approve', asyncHandler(approve));
  router.post('/refunds/:id/refuse', asyncHandler(refuse));

  return router;
}
