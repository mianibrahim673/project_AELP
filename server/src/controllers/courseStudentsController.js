import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import { notFound, ownCourse } from './ownCourse.js';

const byName = new Intl.Collator('en', { sensitivity: 'base' });

// The students of the instructor's own course. Only their names and what they did in this course:
// an email address is private, and the instructor does not need it here.
export async function listCourseStudents(req, res) {
  const course = await Course.findOne(ownCourse(req)).select('title lessons._id');
  if (!course) throw notFound();
  const enrollments = await Enrollment.find({ course: course._id })
    .select('user done lastLesson openedAt createdAt')
    .populate('user', 'fullName');

  const lessons = new Set(course.lessons.map(({ id }) => id));
  const students = enrollments
    .map(({ id, user, done, lastLesson, openedAt, createdAt }) => ({
      // Of the enrollment, because a deleted account has none.
      id,
      name: user?.fullName ?? 'Deleted account',
      joinedAt: createdAt,
      done: done.filter((lesson) => lessons.has(lesson.toString())).length,
      // When the student opened a lesson last, or null before the first one.
      lastActiveAt: lastLesson && openedAt,
    }))
    .sort((a, b) => byName.compare(a.name, b.name) || (a.id < b.id ? -1 : 1));
  res.json({ course: { id: course.id, title: course.title, lessons: lessons.size }, students });
}
