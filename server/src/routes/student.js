import { Router } from 'express';
import {
  downloadLearningFile,
  viewLearningFile,
  enroll,
  listLearning,
  openCourseState,
  openLearning,
  playLesson,
  savePosition,
  saveProgress,
} from '../controllers/learningController.js';
import { askClassQuestion, joinClass, openClass, openClassQuestions, playClassRecording } from '../controllers/classRoomController.js';
import { listNotifications, readAllNotifications, readNotification } from '../controllers/notificationController.js';
import { buy, openReceipt } from '../controllers/paymentController.js';
import { openQuizResult, openStudentQuiz, saveQuizAnswers, startQuiz, submitQuiz } from '../controllers/quizRoomController.js';
import { addRefund, openRefund } from '../controllers/refundController.js';
import { openStudentTask } from '../controllers/taskController.js';
import { addMoney, listTransactions, openWallet } from '../controllers/walletController.js';
import { addToWishlist, listWishlist, removeFromWishlist } from '../controllers/wishlistController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Everything that belongs to one student.
export function createStudentRouter() {
  const router = Router();
  router.use(requireDatabase, requireAuth, requireRole('student'));

  router.get('/courses/:id/state', asyncHandler(openCourseState));
  router.post('/courses/:id/enroll', asyncHandler(enroll));
  router.post('/courses/:id/buy', asyncHandler(buy));
  router.get('/courses/:id/receipt', asyncHandler(openReceipt));
  router.route('/courses/:id/refund').get(asyncHandler(openRefund)).post(asyncHandler(addRefund));
  router.get('/learning', asyncHandler(listLearning));
  router.get('/learning/:id', asyncHandler(openLearning));
  router.get('/learning/:id/lessons/:lessonId/video', asyncHandler(playLesson));
  router.put('/learning/:id/lessons/:lessonId/progress', asyncHandler(saveProgress));
  router.put('/learning/:id/lessons/:lessonId/position', asyncHandler(savePosition));
  router.get('/learning/:id/resources/:resourceId/file', asyncHandler(downloadLearningFile));
  router.get('/learning/:id/resources/:resourceId/view', asyncHandler(viewLearningFile));
  router.get('/classes/:id', asyncHandler(openClass));
  router.post('/classes/:id/join', asyncHandler(joinClass));
  router.get('/classes/:id/recording', asyncHandler(playClassRecording));
  router.route('/classes/:id/questions').get(asyncHandler(openClassQuestions)).post(asyncHandler(askClassQuestion));
  router.get('/quizzes/:id', asyncHandler(openStudentQuiz));
  router.post('/quizzes/:id/attempts', asyncHandler(startQuiz));
  router.put('/quiz-attempts/:id', asyncHandler(saveQuizAnswers));
  router.post('/quiz-attempts/:id/submit', asyncHandler(submitQuiz));
  router.get('/quiz-attempts/:id', asyncHandler(openQuizResult));
  router.get('/tasks/:id', asyncHandler(openStudentTask));
  router.get('/notifications', asyncHandler(listNotifications));
  router.put('/notifications/read', asyncHandler(readAllNotifications));
  router.put('/notifications/:id/read', asyncHandler(readNotification));
  router.get('/wishlist', asyncHandler(listWishlist));
  router.route('/wishlist/:id').put(asyncHandler(addToWishlist)).delete(asyncHandler(removeFromWishlist));
  router.get('/wallet', asyncHandler(openWallet));
  router.post('/wallet/deposits', asyncHandler(addMoney));
  router.get('/wallet/transactions', asyncHandler(listTransactions));

  return router;
}
