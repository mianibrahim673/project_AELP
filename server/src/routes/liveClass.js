import { Router } from 'express';
import { exportAttendance, openAttendance } from '../controllers/attendanceController.js';
import { markQuestion, openQuestions, removeQuestion } from '../controllers/classQuestionController.js';
import {
  addLiveClass,
  changeLiveClass,
  deleteLiveClass,
  listLiveClasses,
} from '../controllers/liveClassController.js';
import {
  deleteRecording,
  listRecordings,
  playRecording,
  saveRecording,
  shareRecording,
} from '../controllers/recordingController.js';
import { limitRequests } from '../middleware/limitRequests.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// An instructor's own live classes.
export function createLiveClassRouter({ videoLimit = 100 } = {}) {
  const router = Router();
  router.use(requireDatabase, requireAuth, requireRole('instructor'));

  router.route('/').get(asyncHandler(listLiveClasses)).post(asyncHandler(addLiveClass));
  router.get('/recordings', asyncHandler(listRecordings));
  router.route('/:id').put(asyncHandler(changeLiveClass)).delete(asyncHandler(deleteLiveClass));
  router.get('/:id/attendance', asyncHandler(openAttendance));
  router.get('/:id/attendance.csv', asyncHandler(exportAttendance));
  // The body of the upload is the file itself. See readUploadHeaders in validators/upload.js.
  router
    .route('/:id/recording')
    .put(limitRequests(videoLimit), asyncHandler(saveRecording))
    .get(asyncHandler(playRecording))
    .delete(asyncHandler(deleteRecording));
  router.put('/:id/recording/shared', asyncHandler(shareRecording));
  router.get('/:id/questions', asyncHandler(openQuestions));
  router.route('/:id/questions/:questionId').put(asyncHandler(markQuestion)).delete(asyncHandler(removeQuestion));

  return router;
}
