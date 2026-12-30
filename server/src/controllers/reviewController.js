import Course from '../models/Course.js';
import { logged } from '../services/activity.js';
import { isAboutSelf } from '../services/staff.js';
import { storage } from '../services/storage.js';
import { HttpError } from '../utils/httpError.js';
import { parseReason, parseVersion } from '../validators/review.js';
import { WITH_CATEGORY, categoryView, pendingEditView } from './courseController.js';
import { sendResource, sendVideo } from './courseFiles.js';
import { outlineView } from './lessonController.js';
import { notFound, readId } from './ownCourse.js';
import { resourceView } from './resourceController.js';

// An admin checks two things: a whole course before it is published, and new information for a
// course that was published already. An admin sees a course only while one of them waits.

const WAITING_EDIT = { pendingEdit: { $ne: null }, 'pendingEdit.refusal': null };
const WAITING = { $or: [{ status: 'review' }, WAITING_EDIT] };
const WITH_PEOPLE = [...WITH_CATEGORY, { path: 'instructor', select: 'fullName' }];

const isWholeCourse = ({ status }) => status === 'review';

// Says exactly what is waiting. A course that was withdrawn, changed and submitted again has
// another version. Courses from before this story have no time.
const versionOf = (course) =>
  isWholeCourse(course) ? (course.submittedAt?.toISOString() ?? '') : course.pendingEdit.id;

const waitingView = (course) => ({
  id: course.id,
  title: course.title,
  instructor: course.instructor?.fullName ?? 'Deleted account',
  kind: isWholeCourse(course) ? 'course' : 'information',
  sentAt: isWholeCourse(course) ? (course.submittedAt ?? course.updatedAt) : course.pendingEdit.sentAt,
});

async function findWaiting(req) {
  const course = await Course.findOne({ _id: readId(req.params.id, notFound()), ...WAITING }).populate(WITH_PEOPLE);
  if (!course) throw notFound();
  return course;
}

// The one that waits longest is first.
export async function listReviews(req, res) {
  const courses = await Course.find(WAITING).select('-sections -lessons -resources').populate(WITH_PEOPLE);
  res.json({ reviews: courses.map(waitingView).sort((a, b) => a.sentAt - b.sentAt) });
}

export async function openReview(req, res) {
  const course = await findWaiting(req);
  res.json({
    review: {
      ...waitingView(course),
      version: versionOf(course),
      description: course.description,
      category: categoryView(course.category),
      level: course.level,
      outcomes: course.outcomes,
      coverUrl: storage.url(course.cover),
      price: course.price,
      publishOn: course.publishOn,
      ...outlineView(course),
      resources: course.resources.map(resourceView),
      pendingEdit: isWholeCourse(course) ? null : pendingEditView(course.pendingEdit),
    },
  });
}

// Finds the waiting course and the search that finds it only in the version that the admin has read.
async function findRead(req) {
  const course = await findWaiting(req);
  if (await isAboutSelf(req.staff, course.instructor?._id)) {
    throw new HttpError(403, 'This is your own course, so someone else must decide');
  }
  const version = parseVersion(req.body);
  if (version !== versionOf(course)) throw changedMeanwhile();
  const same = isWholeCourse(course)
    ? { status: 'review', submittedAt: course.submittedAt ?? null }
    : { ...WAITING_EDIT, 'pendingEdit._id': course.pendingEdit._id };
  return { course, same: { _id: course._id, ...same } };
}

const changedMeanwhile = () =>
  new HttpError(409, 'The instructor changed this a moment ago. Please reload the page and check it again.');

// action: the text for the activity log.
async function decide(req, res, { course, same }, action, changes) {
  await logged(req.staff, action, async (session) => {
    const { matchedCount } = await Course.updateOne(same, { $set: changes }, { session, runValidators: true });
    if (matchedCount === 0) throw changedMeanwhile();
    return { target: course.title, details: `By ${waitingView(course).instructor}` };
  });
  res.json({ done: true });
}

export async function approveReview(req, res) {
  const read = await findRead(req);
  const { course } = read;
  if (isWholeCourse(course)) {
    await decide(req, res, read, 'Approved a course', { status: 'published', refusal: null });
    return;
  }
  const { title, description, category, level, outcomes } = course.pendingEdit;
  // category is populated here, and null when it was deleted.
  if (!category) throw new HttpError(409, 'The category of these changes was deleted. Please send them back.');
  const changes = { title, description, category: category._id, level, outcomes, pendingEdit: null };
  await decide(req, res, read, 'Approved new course information', changes);
}

// The course becomes a draft again. New information stays with its instructor, and students keep
// seeing the old one.
export async function refuseReview(req, res) {
  const refusal = parseReason(req.body);
  const read = await findRead(req);
  if (isWholeCourse(read.course)) await decide(req, res, read, 'Sent back a course', { status: 'draft', refusal });
  else await decide(req, res, read, 'Sent back new course information', { 'pendingEdit.refusal': refusal });
}

export const playReviewVideo = async (req, res) => sendVideo(res, await findWaiting(req), req.params.lessonId);
export const downloadReviewFile = async (req, res) =>
  sendResource(req, res, await findWaiting(req), req.params.resourceId);
