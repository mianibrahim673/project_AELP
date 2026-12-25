import { Router } from 'express';
import {
  addCourse,
  changeCourse,
  changePrice,
  deleteCourse,
  deleteCourseCover,
  listCourses,
  openCourse,
  saveCourseCover,
  submitCourse,
  withdrawCourse,
} from '../controllers/courseController.js';
import {
  addResource,
  changeResource,
  deleteResource,
  downloadResource,
} from '../controllers/resourceController.js';
import { limitRequests } from '../middleware/limitRequests.js';
import { readUpload } from '../middleware/readUpload.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const readCover = readUpload({ types: ['image/jpeg', 'image/png'], megabytes: 5 });

// An instructor's own courses.
export function createCourseRouter({ courseCoverLimit = 30, resourceLimit = 100 } = {}) {
  const router = Router();
  router.use(requireDatabase, requireAuth, requireRole('instructor'));

  router.route('/').get(asyncHandler(listCourses)).post(asyncHandler(addCourse));
  router
    .route('/:id')
    .get(asyncHandler(openCourse))
    .put(asyncHandler(changeCourse))
    .delete(asyncHandler(deleteCourse));
  router.put('/:id/price', asyncHandler(changePrice));
  router.post('/:id/submit', asyncHandler(submitCourse));
  router.post('/:id/withdraw', asyncHandler(withdrawCourse));
  router
    .route('/:id/cover')
    .put(limitRequests(courseCoverLimit), readCover, asyncHandler(saveCourseCover))
    .delete(asyncHandler(deleteCourseCover));

  // The body of an upload is the file itself. See readUploadHeaders in validators/resource.js.
  router.post('/:id/resources', limitRequests(resourceLimit), asyncHandler(addResource));
  router
    .route('/:id/resources/:resourceId')
    .put(asyncHandler(changeResource))
    .delete(asyncHandler(deleteResource));
  router.get('/:id/resources/:resourceId/file', asyncHandler(downloadResource));

  return router;
}
