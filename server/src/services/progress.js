import { isLessonOpen } from './courseVisibility.js';

// The lessons in the order of their sections. In the database, a lesson that was added later is at
// the end, also when its section is the first one.
export function lessonsInOrder(course) {
  return course.sections.flatMap(({ _id }) => course.lessons.filter(({ section }) => section.equals(_id)));
}

// How far a student is in a course. enrollment: with "done" (ids of lessons) and "lastLesson".
export function progressOf(enrollment, course) {
  const lessons = lessonsInOrder(course);
  const isDone = ({ _id }) => enrollment.done.some((id) => id.equals(_id));
  const waiting = (lesson) => isLessonOpen(lesson) && !isDone(lesson);
  // Continue with the last opened lesson, or with the one after it. When nothing is left there,
  // the student may have skipped one before it.
  const last = lessons.findIndex(({ _id }) => _id.equals(enrollment.lastLesson));
  const next = lessons.slice(Math.max(last, 0)).find(waiting) ?? lessons.find(waiting);
  const done = lessons.filter(isDone);
  return {
    done: done.map(({ id }) => id),
    total: lessons.length,
    // null: all are done, or the others open on a later day.
    next: next ? { id: next.id, title: next.title } : null,
    isComplete: lessons.length > 0 && done.length === lessons.length,
  };
}
