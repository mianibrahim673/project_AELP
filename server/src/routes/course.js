import { Router } from 'express';
import {
  addCourse,
  changeCourse,
  changePrice,
  deleteCourse,
  deleteCourseCover,
  deletePendingEdit,
  listCourses,
  openCourse,
  publishCourse,
  saveCourseCover,
  submitCourse,
  unpublishCourse,
  withdrawCourse,
} from '../controllers/courseController.js';
import { sendCourseStudents } from '../controllers/courseStudentsController.js';
import { addGroup, deleteGroup, moveStudent, renameGroup } from '../controllers/groupController.js';
import {
  addLesson,
  addSection,
  changeLesson,
  changeOutline,
  changePreview,
  changeSection,
  deleteLesson,
  deleteSection,
  playVideo,
  saveVideo,
} from '../controllers/lessonController.js';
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
export function createCourseRouter({ courseCoverLimit = 30, resourceLimit = 100, videoLimit = 100 } = {}) {
  const router = Router();
  router.use(requireDatabase, requireAuth, requireRole('instructor'));

  router.route('/').get(asyncHandler(listCourses)).post(asyncHandler(addCourse));
  router
    .route('/:id')
    .get(asyncHandler(openCourse))
    .put(asyncHandler(changeCourse))
    .delete(asyncHandler(deleteCourse));
  router.get('/:id/students', asyncHandler(sendCourseStudents));
  router.put('/:id/students/:enrollmentId/group', asyncHandler(moveStudent));
  router.post('/:id/groups', asyncHandler(addGroup));
  router.route('/:id/groups/:groupId').put(asyncHandler(renameGroup)).delete(asyncHandler(deleteGroup));
  router.delete('/:id/pending-edit', asyncHandler(deletePendingEdit));
  router.put('/:id/price', asyncHandler(changePrice));
  router.post('/:id/submit', asyncHandler(submitCourse));
  router.post('/:id/withdraw', asyncHandler(withdrawCourse));
  router.post('/:id/publish', asyncHandler(publishCourse));
  router.post('/:id/unpublish', asyncHandler(unpublishCourse));
  router
    .route('/:id/cover')
    .put(limitRequests(courseCoverLimit), readCover, asyncHandler(saveCourseCover))
    .delete(asyncHandler(deleteCourseCover));

  router.post('/:id/sections', asyncHandler(addSection));
  router
    .route('/:id/sections/:sectionId')
    .put(asyncHandler(changeSection))
    .delete(asyncHandler(deleteSection));
  router.put('/:id/outline', asyncHandler(changeOutline));
  router.post('/:id/lessons', asyncHandler(addLesson));
  router
    .route('/:id/lessons/:lessonId')
    .put(asyncHandler(changeLesson))
    .delete(asyncHandler(deleteLesson));
  router.put('/:id/lessons/:lessonId/preview', asyncHandler(changePreview));

  // The body of an upload is the file itself. See readUploadHeaders in validators/upload.js.
  router
    .route('/:id/lessons/:lessonId/video')
    .put(limitRequests(videoLimit), asyncHandler(saveVideo))
    .get(asyncHandler(playVideo));
  router.post('/:id/resources', limitRequests(resourceLimit), asyncHandler(addResource));
  router
    .route('/:id/resources/:resourceId')
    .put(asyncHandler(changeResource))
    .delete(asyncHandler(deleteResource));
  router.get('/:id/resources/:resourceId/file', asyncHandler(downloadResource));

  return router;
}
