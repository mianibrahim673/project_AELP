import Course from '../models/Course.js';
import WishlistItem from '../models/WishlistItem.js';
import { visibleCourses } from '../services/courseVisibility.js';
import { CARD_FIELDS, WITH_NAMES, catalogView } from './catalogController.js';
import { notFound, readId } from './ownCourse.js';

const DUPLICATE_KEY = 11000;

// The user is always req.user, so nobody can see or change the wishlist of someone else.
const ownItem = (req) => ({ user: req.user._id, course: readId(req.params.id, notFound()) });

// The course that was saved last is first. A course that students cannot find now is left out, but
// it stays saved, so it is back when it is published again.
export async function listWishlist(req, res) {
  const items = await WishlistItem.find({ user: req.user._id }).sort({ _id: -1 });
  const courses = await Course.find({ ...visibleCourses(), _id: { $in: items.map(({ course }) => course) } })
    .select(CARD_FIELDS)
    .populate(WITH_NAMES);
  const byId = new Map(courses.map((course) => [course.id, course]));
  const shown = items.map(({ course }) => byId.get(course.toString())).filter(Boolean);
  res.json({ courses: shown.map(catalogView), hidden: items.length - shown.length });
}

// Saving a saved course again changes nothing.
export async function addToWishlist(req, res) {
  const own = ownItem(req);
  if (!(await Course.exists({ ...visibleCourses(), _id: own.course }))) throw notFound();
  try {
    await WishlistItem.updateOne(own, { $setOnInsert: own }, { upsert: true });
  } catch (error) {
    // Two clicks at the same moment: the other one has saved it.
    if (error.code !== DUPLICATE_KEY) throw error;
  }
  res.json({ inWishlist: true });
}

// Also for a course that students cannot find any more.
export async function removeFromWishlist(req, res) {
  await WishlistItem.deleteOne(ownItem(req));
  res.json({ inWishlist: false });
}

// What the page of a course must know about this student.
export async function openCourseState(req, res) {
  res.json({ inWishlist: Boolean(await WishlistItem.exists(ownItem(req))) });
}
