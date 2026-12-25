import mongoose from 'mongoose';
import { PRICE_RULES } from '../config/courses.js';
import Category from '../models/Category.js';
import Course from '../models/Course.js';
import { courseChecklist } from '../services/courseReadiness.js';
import { prepareCourseCover } from '../services/photo.js';
import { storage } from '../services/storage.js';
import { HttpError } from '../utils/httpError.js';
import { parseCourse } from '../validators/course.js';
import { parseCoursePrice } from '../validators/coursePrice.js';
import { coverHandlers } from './coverHandlers.js';

const notFound = () => new HttpError(404, 'Course not found');
const WITH_CATEGORY = { path: 'category', select: 'name' };

// A course in the list.
const courseView = (course) => ({
  id: course.id,
  title: course.title,
  description: course.description,
  category: course.category && { id: course.category.id, name: course.category.name },
  level: course.level,
  outcomes: course.outcomes,
  status: course.status,
  updatedAt: course.updatedAt,
  coverUrl: storage.url(course.cover),
  price: course.price,
  publishOn: course.publishOn,
  // Nobody can enroll or rate yet. The stories that add these fill them in here.
  students: 0,
  rating: null,
});

// One open course, with what it needs before it can be submitted.
const fullView = async (course) => ({ ...courseView(course), checklist: await courseChecklist(course) });

// Every search includes the logged-in user, so the course of someone else is "not found".
function ownCourse(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound();
  return { _id: req.params.id, instructor: req.user._id };
}

const ownDraft = (req) => ({ ...ownCourse(req), status: 'draft' });

// The error when the user's own draft was not found.
async function notDraft({ _id, instructor }) {
  const course = await Course.findOne({ _id, instructor });
  if (!course) return notFound();
  return new HttpError(
    409,
    course.status === 'review'
      ? 'This course is in review. Withdraw it to a draft first.'
      : 'Only a draft can be changed or deleted',
  );
}

// Changes the user's own course and sends it. own: which one, and the status that it must have.
async function update(own, changes, res, refusal = notDraft) {
  const course = await Course.findOneAndUpdate(
    own,
    { $set: changes },
    { returnDocument: 'after', runValidators: true },
  ).populate(WITH_CATEGORY);
  if (!course) throw await refusal(own);
  res.json({ course: await fullView(course) });
}

// A new choice must be one that the public list shows: visible, and not under a hidden parent.
async function checkCategory(id) {
  const category = await Category.findById(id).populate('parent', 'visible');
  if (!category?.visible || category.parent?.visible === false) {
    throw new HttpError(400, 'Please check the form', { category: 'Choose a category from the list' });
  }
}

// Last changed first.
export async function listCourses(req, res) {
  const courses = await Course.find({ instructor: req.user._id })
    .sort({ updatedAt: -1, _id: -1 })
    .populate(WITH_CATEGORY);
  res.json({ courses: courses.map(courseView) });
}

export async function openCourse(req, res) {
  const course = await Course.findOne(ownCourse(req)).populate(WITH_CATEGORY);
  if (!course) throw notFound();
  res.json({ course: await fullView(course), priceRules: PRICE_RULES });
}

export async function addCourse(req, res) {
  const details = parseCourse(req.body);
  await checkCategory(details.category);
  const course = await Course.create({ ...details, instructor: req.user._id });
  res.status(201).json({ course: await fullView(await course.populate(WITH_CATEGORY)) });
}

export async function changeCourse(req, res) {
  const own = ownDraft(req);
  const details = parseCourse(req.body);
  const before = await Course.findOne(own);
  if (!before) throw await notDraft(own);
  // A course may keep its category after an admin has hidden it.
  if (!before.category.equals(details.category)) await checkCategory(details.category);

  await update(own, details, res);
}

export async function changePrice(req, res) {
  const own = ownDraft(req);
  const before = await Course.findOne(own);
  if (!before) throw await notDraft(own);
  await update(own, parseCoursePrice(req.body, before.publishOn), res);
}

// Nothing here sets "published". That belongs to the admin's review, which does not exist yet.
export async function submitCourse(req, res) {
  const own = ownDraft(req);
  const course = await Course.findOne(own);
  if (!course) throw await notDraft(own);

  const needs = (await courseChecklist(course)).filter(({ done }) => !done).map(({ need }) => need);
  if (needs.length > 0) throw new HttpError(400, `This course still needs: ${needs.join('; ')}`);

  // With updatedAt, a change made since the check above is not submitted unchecked.
  await update({ ...own, updatedAt: course.updatedAt }, { status: 'review' }, res, async () =>
    (await Course.exists(own))
      ? new HttpError(409, 'The course was changed a moment ago. Please try again.')
      : notDraft(own),
  );
}

export async function withdrawCourse(req, res) {
  const own = ownCourse(req);
  await update({ ...own, status: 'review' }, { status: 'draft' }, res, async () =>
    (await Course.exists(own)) ? new HttpError(409, 'Only a course in review can be withdrawn') : notFound(),
  );
}

export async function deleteCourse(req, res) {
  const own = ownDraft(req);
  const course = await Course.findOneAndDelete(own);
  if (!course) throw await notDraft(own);
  if (course.cover) await storage.discard(course.cover);
  res.json({ deleted: true });
}

export const { save: saveCourseCover, remove: deleteCourseCover } = coverHandlers({
  Model: Course,
  findOwn: ownDraft,
  prepare: prepareCourseCover,
  notFound: notDraft,
  view: async (course) => ({ coverUrl: storage.url(course.cover), checklist: await courseChecklist(course) }),
});
