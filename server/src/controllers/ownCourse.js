import mongoose from 'mongoose';
import Course from '../models/Course.js';
import { HttpError } from '../utils/httpError.js';

export const notFound = () => new HttpError(404, 'Course not found');

// Every search includes the logged-in user, so the course of someone else is "not found".
export function ownCourse(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound();
  return { _id: req.params.id, instructor: req.user._id };
}

export const ownDraft = (req) => ({ ...ownCourse(req), status: 'draft' });

// The error when the user's own draft was not found.
export async function notDraft({ _id, instructor }) {
  const course = await Course.findOne({ _id, instructor });
  if (!course) return notFound();
  return new HttpError(
    409,
    course.status === 'review'
      ? 'This course is in review. Withdraw it to a draft first.'
      : 'Only a draft can be changed or deleted',
  );
}
