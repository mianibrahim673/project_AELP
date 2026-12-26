const MIN_DESCRIPTION = 50;
const NEEDS_DESCRIPTION = `A description of at least ${MIN_DESCRIPTION} characters`;
const NEEDS_OUTCOME = 'At least one learning outcome';
const hasDescription = ({ description }) => description.length >= MIN_DESCRIPTION;
const hasOutcome = ({ outcomes }) => outcomes.length > 0;

// The same for new information of a published course: a message for each form field, or null.
export const informationProblems = (details) => ({
  description: hasDescription(details) ? null : `${NEEDS_DESCRIPTION} is needed`,
  outcomes: hasOutcome(details) ? null : `${NEEDS_OUTCOME} is needed`,
});

// What a course needs before it can be submitted. A draft may be saved without these.
// Returns [{ label, need, done }]. need: what the instructor still has to add.
export function courseChecklist(course) {
  const { lessons } = course;
  return [
    {
      label: 'Title and description',
      need: NEEDS_DESCRIPTION,
      done: hasDescription(course),
    },
    {
      label: 'At least one lesson',
      need: lessons.length > 0 ? 'A video in every lesson' : 'At least one lesson',
      done: lessons.length > 0 && lessons.every(({ file }) => file),
    },
    { label: 'Learning outcomes', need: NEEDS_OUTCOME, done: hasOutcome(course) },
    { label: 'Cover image', need: 'A cover image', done: Boolean(course.cover) },
    // 0 is a real choice: a free course.
    { label: 'Price', need: 'A price, or the choice "Free course"', done: course.price !== null },
  ];
}
