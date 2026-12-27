import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Group from '../models/Group.js';
import { quizAverages } from '../services/quizAttempts.js';
import { notFound, ownCourse } from './ownCourse.js';

const byName = new Intl.Collator('en', { sensitivity: 'base' });

// The students of the instructor's own course, and its groups. Only their names and what they did in this course:
// an email address is private, and the instructor does not need it here.
export async function sendCourseStudents(req, res) {
  const course = await Course.findOne(ownCourse(req)).select('title lessons._id');
  if (!course) throw notFound();
  const [enrollments, groups, averages] = await Promise.all([
    Enrollment.find({ course: course._id })
      .select('user group done lastLesson openedAt createdAt')
      .populate('user', 'fullName'),
    Group.find({ course: course._id }).sort({ key: 1 }),
    quizAverages(course._id),
  ]);

  const lessons = new Set(course.lessons.map(({ id }) => id));
  const students = enrollments
    .map(({ id, user, group, done, lastLesson, openedAt, createdAt }) => ({
      // Of the enrollment, because a deleted account has none.
      id,
      name: user?.fullName ?? 'Deleted account',
      // The id of the group, or null.
      group: groups.find(({ _id }) => _id.equals(group))?.id ?? null,
      joinedAt: createdAt,
      done: done.filter((lesson) => lessons.has(lesson.toString())).length,
      // In percent, or null before the first quiz.
      quizAverage: averages.get(user?.id) ?? null,
      // When the student opened a lesson last, or null before the first one.
      lastActiveAt: lastLesson && openedAt,
    }))
    .sort((a, b) => byName.compare(a.name, b.name) || (a.id < b.id ? -1 : 1));
  res.json({
    course: { id: course.id, title: course.title, lessons: lessons.size },
    students,
    groups: groups.map(({ id, name }) => ({ id, name })),
  });
}
