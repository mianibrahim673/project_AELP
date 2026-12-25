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
import { limitRequests } from '../middleware/limitRequests.js';
import { readUpload } from '../middleware/readUpload.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const readCover = readUpload({ types: ['image/jpeg', 'image/png'], megabytes: 5 });

// An instructor's own courses.
export function createCourseRouter({ courseCoverLimit = 30 } = {}) {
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

  return router;
}
