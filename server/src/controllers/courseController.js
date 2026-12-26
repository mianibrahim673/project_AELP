import { LESSON_RULES, PRICE_RULES, RESOURCE_RULES } from '../config/courses.js';
import Category from '../models/Category.js';
import Course from '../models/Course.js';
import LiveClass from '../models/LiveClass.js';
import { courseChecklist, informationProblems } from '../services/courseReadiness.js';
import { prepareCourseCover } from '../services/photo.js';
import { privateStorage, storage } from '../services/storage.js';
import { HttpError } from '../utils/httpError.js';
import { parseCourse } from '../validators/course.js';
import { parseCoursePrice } from '../validators/coursePrice.js';
import { refuseProblems } from '../validators/fields.js';
import { coverHandlers } from './coverHandlers.js';
import { outlineView } from './lessonController.js';
import { notDraft, notFound, ownCourse, ownDraft } from './ownCourse.js';
import { resourceView } from './resourceController.js';

const WITH_CATEGORY = [
  { path: 'category', select: 'name' },
  { path: 'pendingEdit.category', select: 'name' },
];
const categoryView = (category) => category && { id: category.id, name: category.name };

const pendingEditView = (edit) =>
  edit && {
    title: edit.title,
    description: edit.description,
    category: categoryView(edit.category),
    level: edit.level,
    outcomes: edit.outcomes,
    sentAt: edit.sentAt,
  };

// A course in the list.
const courseView = (course) => ({
  id: course.id,
  title: course.title,
  description: course.description,
  category: categoryView(course.category),
  level: course.level,
  outcomes: course.outcomes,
  status: course.status,
  updatedAt: course.updatedAt,
  coverUrl: storage.url(course.cover),
  price: course.price,
  publishOn: course.publishOn,
  // New information that waits for an admin. Everything above is what students see.
  pendingEdit: pendingEditView(course.pendingEdit),
  // Nobody can enroll or rate yet. The stories that add these fill them in here.
  students: 0,
  rating: null,
});

// One open course, with its content and with what it needs before it can be submitted.
const fullView = (course) => ({
  ...courseView(course),
  ...outlineView(course),
  resources: course.resources.map(resourceView),
  checklist: courseChecklist(course),
});

// Changes the user's own course and sends it. own: which one, and the status that it must have.
async function update(own, changes, res, refusal = notDraft) {
  const course = await Course.findOneAndUpdate(
    own,
    { $set: changes },
    { returnDocument: 'after', runValidators: true },
  ).populate(WITH_CATEGORY);
  if (!course) throw await refusal(own);
  res.json({ course: fullView(course) });
}

// The user's own course while its information and price can be changed: not during the review.
const ownChangeable = (req) => ({ ...ownCourse(req), status: { $in: ['draft', 'published'] } });

// The error when the status changed after the course was read.
const changedMeanwhile = async (own) =>
  (await Course.exists({ _id: own._id, instructor: own.instructor }))
    ? new HttpError(409, 'The course was changed a moment ago. Please try again.')
    : notFound();

// Whether the course already has this information.
const isSame = (course, details) =>
  ['title', 'description', 'level'].every((name) => course[name] === details[name]) &&
  course.category.equals(details.category) &&
  course.outcomes.length === details.outcomes.length &&
  details.outcomes.every((outcome, index) => outcome === course.outcomes[index]);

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
    .select('-sections -lessons -resources')
    .sort({ updatedAt: -1, _id: -1 })
    .populate(WITH_CATEGORY);
  res.json({ courses: courses.map(courseView) });
}

export async function openCourse(req, res) {
  const course = await Course.findOne(ownCourse(req)).populate(WITH_CATEGORY);
  if (!course) throw notFound();
  res.json({
    course: fullView(course),
    priceRules: PRICE_RULES,
    resourceRules: RESOURCE_RULES,
    lessonRules: LESSON_RULES,
  });
}

export async function addCourse(req, res) {
  const details = parseCourse(req.body);
  await checkCategory(details.category);
  const course = await Course.create({ ...details, instructor: req.user._id });
  res.status(201).json({ course: fullView(await course.populate(WITH_CATEGORY)) });
}

export async function changeCourse(req, res) {
  const own = ownChangeable(req);
  const details = parseCourse(req.body);
  const before = await Course.findOne(own);
  if (!before) throw await notDraft(own);
  const isPublished = before.status === 'published';
  if (isPublished) refuseProblems(informationProblems(details));
  // A course may keep its category after an admin has hidden it.
  if (!before.category.equals(details.category)) await checkCategory(details.category);

  // Students must never see something that no admin has checked. So a published course keeps its
  // information, and the new one waits beside it.
  await update(
    { ...own, status: before.status },
    isPublished ? { pendingEdit: isSame(before, details) ? null : details } : details,
    res,
    changedMeanwhile,
  );
}

// Takes back new information that no admin has checked yet.
export async function deletePendingEdit(req, res) {
  const own = { ...ownCourse(req), status: 'published' };
  await update(own, { pendingEdit: null }, res, async () =>
    (await Course.exists(ownCourse(req))) ? new HttpError(409, 'There are no changes to take back') : notFound(),
  );
}

export async function changePrice(req, res) {
  const own = ownChangeable(req);
  const before = await Course.findOne(own);
  if (!before) throw await notDraft(own);
  const details = parseCoursePrice(req.body, before.publishOn);
  if (before.status === 'draft') {
    await update({ ...own, status: 'draft' }, details, res, changedMeanwhile);
    return;
  }

  // A published course always has a price, and its day to publish has passed.
  const { price } = details;
  refuseProblems({ price: price === null ? 'Choose a price, or make the course free' : null });
  await update({ ...own, status: before.status }, { price }, res, changedMeanwhile);
}

// Nothing here sets "published". That belongs to the admin's review, which does not exist yet.
export async function submitCourse(req, res) {
  const own = ownDraft(req);
  const course = await Course.findOne(own);
  if (!course) throw await notDraft(own);

  const needs = courseChecklist(course).filter(({ done }) => !done).map(({ need }) => need);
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
  await LiveClass.deleteMany({ course: course._id });
  if (course.cover) await storage.discard(course.cover);
  const files = [...course.lessons, ...course.resources].map(({ file }) => file).filter(Boolean);
  await Promise.all(files.map((file) => privateStorage.discard(file)));
  res.json({ deleted: true });
}

export const { save: saveCourseCover, remove: deleteCourseCover } = coverHandlers({
  Model: Course,
  findOwn: ownDraft,
  prepare: prepareCourseCover,
  notFound: notDraft,
  view: (course) => ({ coverUrl: storage.url(course.cover), checklist: courseChecklist(course) }),
});
