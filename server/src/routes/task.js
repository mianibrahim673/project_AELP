import { Router } from 'express';
import { addTask, changeTask, deleteTask, listTasks, openTask } from '../controllers/taskController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// An instructor's own assignments and projects.
export function createTaskRouter() {
  const router = Router();
  router.use(requireDatabase, requireAuth, requireRole('instructor'));

  router.route('/').get(asyncHandler(listTasks)).post(asyncHandler(addTask));
  router.route('/:id').get(asyncHandler(openTask)).put(asyncHandler(changeTask)).delete(asyncHandler(deleteTask));

  return router;
}
