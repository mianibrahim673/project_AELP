import { lessons } from './lessons.js';

const MIN_DESCRIPTION = 50;

// What a course needs before it can be submitted. A draft may be saved without these.
// Returns [{ label, need, done }]. need: what the instructor still has to add.
export async function courseChecklist(course) {
  const lessonCount = await lessons.count(course._id);
  return [
    {
      label: 'Title and description',
      need: `A description of at least ${MIN_DESCRIPTION} characters`,
      done: course.description.length >= MIN_DESCRIPTION,
    },
    { label: 'At least one lesson', need: 'At least one lesson', done: lessonCount > 0 },
    { label: 'Learning outcomes', need: 'At least one learning outcome', done: course.outcomes.length > 0 },
    { label: 'Cover image', need: 'A cover image', done: Boolean(course.cover) },
    // 0 is a real choice: a free course.
    { label: 'Price', need: 'A price, or the choice "Free course"', done: course.price !== null },
  ];
}
