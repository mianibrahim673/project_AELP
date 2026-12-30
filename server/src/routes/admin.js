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
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireArea, requireStaff } from '../middleware/requireStaff.js';
import {
  addStaff,
  changeStaffRole,
  changeStaffStatus,
  listActivity,
  listStaff,
  removeInvitation,
  sendStaffAgain,
} from '../controllers/staffController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Everything here is only for staff. Each part needs its area. See config/staff.js.
export function createAdminRouter() {
  const router = Router();
  router.use(requireDatabase, requireStaff);
  for (const area of ['categories', 'reviews', 'refunds', 'staff', 'activity']) router.use(`/${area}`, requireArea(area));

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

  router.route('/staff').get(asyncHandler(listStaff)).post(asyncHandler(addStaff));
  router
    .route('/staff/:id/invitation')
    .post(asyncHandler(sendStaffAgain))
    .delete(asyncHandler(removeInvitation));
  router.put('/staff/:id/role', asyncHandler(changeStaffRole));
  router.put('/staff/:id/status', asyncHandler(changeStaffStatus));

  // Only reading: nobody can change or delete an entry.
  router.get('/activity', asyncHandler(listActivity));

  return router;
}
