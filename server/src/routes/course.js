import { Router } from 'express';
import {
  addCourse,
  changeCourse,
  deleteCourse,
  listCourses,
  openCourse,
} from '../controllers/courseController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// An instructor's own courses.
export function createCourseRouter() {
  const router = Router();
  router.use(requireDatabase, requireAuth, requireRole('instructor'));

  router.route('/').get(asyncHandler(listCourses)).post(asyncHandler(addCourse));
  router
    .route('/:id')
    .get(asyncHandler(openCourse))
    .put(asyncHandler(changeCourse))
    .delete(asyncHandler(deleteCourse));

  return router;
}
