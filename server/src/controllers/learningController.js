import { CHECKED_STATUSES } from '../config/courses.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Group from '../models/Group.js';
import LiveClass from '../models/LiveClass.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import WishlistItem from '../models/WishlistItem.js';
import { classesFor } from '../services/classAudience.js';
import { isLessonOpen, visibleCourses } from '../services/courseVisibility.js';
import { findEnrolledCourse } from '../services/enrollment.js';
import { lessonsInOrder, progressOf } from '../services/progress.js';
import { quizzesFor } from '../services/quizAttempts.js';
import { storage } from '../services/storage.js';
import { HttpError } from '../utils/httpError.js';
import { parseSecond } from '../validators/lesson.js';
import { fileNotFound, lessonNotFound, sendResource, sendVideo } from './courseFiles.js';
import { notFound, readId } from './ownCourse.js';
import { resourceView } from './resourceController.js';

const DUPLICATE_KEY = 11000;

// The user is always req.user, so nobody can enroll or open a course for someone else.
const ownCourseId = (req) => ({ user: req.user._id, course: readId(req.params.id, notFound()) });

// What the page of a course must know about this student.
export async function openCourseState(req, res) {
  const own = ownCourseId(req);
  const [enrolled, inWishlist] = await Promise.all([Enrollment.exists(own), WishlistItem.exists(own)]);
  res.json({ enrolled: Boolean(enrolled), inWishlist: Boolean(inWishlist) });
}

// Only a free course. paymentController.js has the others. The server reads the price itself and never takes it from the website.
// Enrolling again changes nothing.
export async function enroll(req, res) {
  const own = ownCourseId(req);
  if (!(await Enrollment.exists(own))) {
    const course = await Course.findOne({ ...visibleCourses(), _id: own.course }).select('price instructor');
    if (!course) throw notFound();
    if (course.instructor.equals(own.user)) throw new HttpError(409, 'This is your own course');
    if (course.price !== 0) throw new HttpError(409, 'This course is not free any more');
    try {
      await Enrollment.create(own);
    } catch (error) {
      // Two clicks at the same moment: the other one has enrolled the student.
      if (error.code !== DUPLICATE_KEY) throw error;
    }
  }
  // The wishlist is for later, and this course has started.
  await WishlistItem.deleteOne(own);
  res.json({ enrolled: true });
}

// Every page, video and file below goes through this, so only enrolled students get them.
async function findOwn(req) {
  const { user, course } = ownCourseId(req);
  const found = await findEnrolledCourse(user, course);
  if (!found) throw notFound();
  return found;
}

const lessonView = (lesson, positions) => ({
  id: lesson.id,
  title: lesson.title,
  section: lesson.section.toString(),
  duration: lesson.duration,
  availableFrom: lesson.availableFrom,
  isOpen: isLessonOpen(lesson),
  // The second where the student stopped.
  position: positions?.get(lesson.id) ?? 0,
});

// Without the link of the meeting. A student gets it from joinClass in classRoomController.js.
// group: the group of the student, or null.
const classView = ({ id, title, group: isForGroup, startsAt, endsAt }, group) => ({
  id,
  title,
  // null: for everyone in the course.
  group: isForGroup && group ? group.name : null,
  startsAt,
  minutes: (endsAt - startsAt) / 60_000,
});

// The courses of the student, the last opened one first.
export async function listLearning(req, res) {
  const enrollments = await Enrollment.find({ user: req.user._id }).sort({ openedAt: -1, _id: -1 });
  const courses = await Course.find({
    _id: { $in: enrollments.map(({ course }) => course) },
    status: { $in: CHECKED_STATUSES },
  })
    .select('title instructor cover sections lessons')
    .populate('instructor', 'fullName');
  const byId = new Map(courses.map((course) => [course.id, course]));
  res.json({
    courses: enrollments
      .map((enrollment) => [enrollment, byId.get(enrollment.course.toString())])
      .filter(([, course]) => course)
      .map(([enrollment, course]) => ({
        id: course.id,
        title: course.title,
        instructor: course.instructor?.fullName ?? 'Deleted account',
        coverUrl: storage.url(course.cover),
        ...progressOf(enrollment, course),
      })),
  });
}

export async function openLearning(req, res) {
  const { enrollment, course } = await findOwn(req);
  const [instructor, group, classes, recorded, quizzes, tasks] = await Promise.all([
    User.findById(course.instructor).select('fullName'),
    enrollment.group && Group.findById(enrollment.group),
    LiveClass.find({ ...classesFor(enrollment), endsAt: { $gt: new Date() } }).sort({ startsAt: 1 }),
    LiveClass.find({ ...classesFor(enrollment), 'recording.shared': true }).sort({ startsAt: -1 }),
    quizzesFor(enrollment.user, course._id),
    Task.find({ course: course._id, isOpen: true }).sort({ dueOn: 1, _id: 1 }),
  ]);
  res.json({
    course: {
      id: course.id,
      title: course.title,
      instructor: instructor?.fullName ?? 'Deleted account',
      sections: course.sections.map(({ id, title }) => ({ id, title })),
      lessons: lessonsInOrder(course).map((lesson) => lessonView(lesson, enrollment.positions)),
      resources: course.resources.map(resourceView),
      liveClasses: classes.map((one) => classView(one, group)),
      recordings: recorded.map((one) => ({ ...classView(one, group), duration: one.recording.duration })),
      quizzes,
      tasks: tasks.map((task) => ({ id: task.id, title: task.title, dueOn: task.dueOn, marks: task.marks })),
    },
    progress: progressOf(enrollment, course),
  });
}

function findOpenLesson(req, course) {
  const lesson = course.lessons.id(req.params.lessonId);
  if (!lesson) throw lessonNotFound();
  if (!isLessonOpen(lesson)) throw new HttpError(403, 'This lesson is not open yet');
  return lesson;
}

// Remembers the lesson as the last opened one. With done: true or false, also whether it is finished.
// A finished video starts from the beginning next time.
export async function saveProgress(req, res) {
  const { enrollment, course } = await findOwn(req);
  const { _id: lesson } = findOpenLesson(req, course);
  const done = req.body?.done;
  const changed = await Enrollment.findOneAndUpdate(
    { _id: enrollment._id },
    {
      $set: { lastLesson: lesson, openedAt: new Date() },
      ...(done === true && { $addToSet: { done: lesson }, $unset: { [`positions.${lesson}`]: 1 } }),
      ...(done === false && { $pull: { done: lesson } }),
    },
    { returnDocument: 'after' },
  );
  if (!changed) throw notFound();
  res.json({ progress: progressOf(changed, course) });
}

// Remembers the second where the student stopped in the video.
export async function savePosition(req, res) {
  const second = parseSecond(req.body);
  const { enrollment, course } = await findOwn(req);
  const { _id: lesson } = findOpenLesson(req, course);
  const { matchedCount } = await Enrollment.updateOne(
    { _id: enrollment._id },
    { $set: { [`positions.${lesson}`]: second } },
  );
  if (matchedCount === 0) throw notFound();
  res.json({ saved: true });
}

export async function playLesson(req, res) {
  const { course } = await findOwn(req);
  const lesson = findOpenLesson(req, course);
  await sendVideo(res, course, lesson.id);
}

async function findOpenFile(req) {
  const { course } = await findOwn(req);
  const resource = course.resources.id(req.params.resourceId);
  if (!resource) throw fileNotFound();
  if (!resource.allowDownload) throw new HttpError(403, 'The instructor does not allow downloads of this file');
  return { course, resource };
}

export async function downloadLearningFile(req, res) {
  const { course, resource } = await findOpenFile(req);
  await sendResource(req, res, course, resource.id);
}

// Shows a PDF in the browser. Everyone who sees a file can also save it, so the same files are open
// here as for a download.
export async function viewLearningFile(req, res) {
  const { course, resource } = await findOpenFile(req);
  if (resource.type !== 'pdf') throw new HttpError(409, 'Only a PDF opens in the browser. Please download this file.');
  await sendResource(req, res, course, resource.id, { inline: true });
}
