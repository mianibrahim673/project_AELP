import { today } from '../utils/day.js';

// A published course with a later day to publish waits until that day. Nothing has to run on that
// day, because every search compares it with today.

// The search for courses that students can find.
export const visibleCourses = () => ({
  status: 'published',
  $or: [{ publishOn: null }, { publishOn: { $lte: today() } }],
});

// Some lessons open later than their course.
export const isLessonOpen = ({ availableFrom }) => !availableFrom || availableFrom <= today();

// Whether everyone may watch this lesson of a visible course, also without an account.
export const isFreePreview = (lesson) => lesson.freePreview && Boolean(lesson.file) && isLessonOpen(lesson);

// The day that a published course still waits for, or null.
export const waitsUntil = ({ status, publishOn }) =>
  status === 'published' && publishOn > today() ? publishOn : null;
