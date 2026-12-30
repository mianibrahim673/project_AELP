import { Router } from 'express';
import { isDatabaseConnected } from '../config/db.js';
import { listCatalog, openCatalogCourse, playPreview } from '../controllers/catalogController.js';
import { listVisibleCategories } from '../controllers/categoryController.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { storage } from '../services/storage.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createAdminRouter } from './admin.js';
import { createAuthRouter } from './auth.js';
import { createCourseRouter } from './course.js';
import { createEarningsRouter } from './earnings.js';
import { createLiveClassRouter } from './liveClass.js';
import { createProfileRouter } from './profile.js';
import { createQuizRouter } from './quiz.js';
import { createStaffRouter } from './staff.js';
import { createStudentRouter } from './student.js';
import { createTaskRouter } from './task.js';

export function createRoutes(options) {
  const router = Router();

  router.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      database: isDatabaseConnected() ? 'connected' : 'disconnected',
    });
  });

  router.use('/auth', createAuthRouter(options));
  router.use('/staff', createStaffRouter(options));
  router.use('/profile', createProfileRouter(options));
  router.use('/files', storage.router());
  router.use('/admin', createAdminRouter());
  router.use('/instructor/courses', createCourseRouter(options));
  router.use('/instructor/live-classes', createLiveClassRouter(options));
  router.use('/instructor/quizzes', createQuizRouter());
  router.use('/instructor/tasks', createTaskRouter());
  router.use('/instructor/earnings', createEarningsRouter());
  router.use('/student', createStudentRouter());
  router.get('/categories', requireDatabase, asyncHandler(listVisibleCategories));
  router.get('/courses', requireDatabase, asyncHandler(listCatalog));
  router.get('/courses/:id', requireDatabase, asyncHandler(openCatalogCourse));
  router.get('/courses/:id/lessons/:lessonId/preview', requireDatabase, asyncHandler(playPreview));

  // Each story adds its own router here.

  return router;
}
