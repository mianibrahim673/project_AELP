const MIN_DESCRIPTION = 50;

// What a course still needs before it can be submitted. A draft may be saved without these.
// Each check returns true when that part is done.
const NEEDED = [
  [`A description of at least ${MIN_DESCRIPTION} characters`, (course) => course.description.length >= MIN_DESCRIPTION],
  ['At least one learning outcome', (course) => course.outcomes.length > 0],
  ['A cover image', (course) => Boolean(course.cover)],
];

// The texts of the missing parts. Empty when the course is ready.
export const missingParts = (course) => NEEDED.filter(([, isDone]) => !isDone(course)).map(([part]) => part);
