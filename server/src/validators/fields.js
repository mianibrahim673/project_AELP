import { isDay, today } from '../utils/day.js';
import { HttpError } from '../utils/httpError.js';

// Checks that several forms share.

// Whether a text can be the id of something in the database.
export const isId = (value) => /^[a-f\d]{24}$/i.test(value);

// For an optional day in the future. saved: the day that is saved already. It may stay after it
// has passed.
export function dayProblem(day, saved) {
  if (!day || day === saved) return null;
  if (!isDay(day)) return 'Choose a real date';
  return day < today() ? 'Choose today or a later day' : null;
}

// Returns a message, or null when the value is fine.
export const lengthProblem = (value, min, max) =>
  value.length < min || value.length > max ? `Use ${min} to ${max} characters` : null;

// The same for a field that may stay empty.
export const optionalProblem = (value, min, max) => (value ? lengthProblem(value, min, max) : null);

// problems: a message for each field, or null when the field is fine.
export function refuseProblems(problems) {
  const fields = Object.fromEntries(Object.entries(problems).filter(([, problem]) => problem));
  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'Please check the form', fields);
  }
}
