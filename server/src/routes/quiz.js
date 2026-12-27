import { Router } from 'express';
import { addQuiz, changeQuiz, deleteQuiz, listQuizzes, openQuiz } from '../controllers/quizController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// An instructor's own quizzes.
export function createQuizRouter() {
  const router = Router();
  router.use(requireDatabase, requireAuth, requireRole('instructor'));

  router.route('/').get(asyncHandler(listQuizzes)).post(asyncHandler(addQuiz));
  router.route('/:id').get(asyncHandler(openQuiz)).put(asyncHandler(changeQuiz)).delete(asyncHandler(deleteQuiz));

  return router;
}
