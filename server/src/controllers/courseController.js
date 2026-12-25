import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Course from '../models/Course.js';
import { HttpError } from '../utils/httpError.js';
import { parseCourse } from '../validators/course.js';

const notFound = () => new HttpError(404, 'Course not found');
const WITH_CATEGORY = { path: 'category', select: 'name' };

const courseView = ({ id, title, category, level, status, updatedAt }) => ({
  id,
  title,
  category: category && { id: category.id, name: category.name },
  level,
  status,
  updatedAt,
  // Nobody can enroll, rate or set a price yet. The stories that add these fill them in here.
  students: 0,
  rating: null,
  price: null,
});

// Every search includes the logged-in user, so the course of someone else is "not found".
function ownCourse(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound();
  return { _id: req.params.id, instructor: req.user._id };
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
  res.json({ course: courseView(course) });
}

export async function addCourse(req, res) {
  const details = parseCourse(req.body);
  await checkCategory(details.category);
  const course = await Course.create({ ...details, instructor: req.user._id });
  res.status(201).json({ course: courseView(await course.populate(WITH_CATEGORY)) });
}

export async function changeCourse(req, res) {
  const own = ownCourse(req);
  const details = parseCourse(req.body);
  const before = await Course.findOne(own);
  if (!before) throw notFound();
  // A course may keep its category after an admin has hidden it.
  if (!before.category.equals(details.category)) await checkCategory(details.category);

  const course = await Course.findOneAndUpdate(
    own,
    { $set: details },
    { returnDocument: 'after', runValidators: true },
  ).populate(WITH_CATEGORY);
  if (!course) throw notFound();
  res.json({ course: courseView(course) });
}

export async function deleteCourse(req, res) {
  const own = ownCourse(req);
  if (await Course.findOneAndDelete({ ...own, status: 'draft' })) return res.json({ deleted: true });
  throw (await Course.exists(own)) ? new HttpError(409, 'Only a draft can be deleted') : notFound();
}
