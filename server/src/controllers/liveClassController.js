import { LIVE_CLASS_RULES } from '../config/liveClasses.js';
import Attendance from '../models/Attendance.js';
import ClassQuestion from '../models/ClassQuestion.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Group from '../models/Group.js';
import LiveClass from '../models/LiveClass.js';
import Notification from '../models/Notification.js';
import { audienceOf } from '../services/classAudience.js';
import { HttpError } from '../utils/httpError.js';
import { parseLiveClass, parseLiveClassCourse, parseLiveClassGroup } from '../validators/liveClass.js';
import { readId } from './ownCourse.js';

const PAST_SHOWN = 20;
export const WITH_COURSE = [
  { path: 'course', select: 'title' },
  { path: 'group', select: 'name' },
];
const DUPLICATE_KEY = 11000;

export const notFound = () => new HttpError(404, 'Live class not found');
const busyThen = () =>
  new HttpError(409, 'Please check the form', { time: 'You have another class at this time' });

// The status of the course does not matter: a class can be planned before the course is published.
export const classView = (liveClass) => ({
  id: liveClass.id,
  title: liveClass.title,
  // null when the course was deleted at the same moment.
  course: liveClass.course && { id: liveClass.course.id, title: liveClass.course.title },
  // null: for everyone in the course.
  group: liveClass.group && { id: liveClass.group.id, name: liveClass.group.name },
  startsAt: liveClass.startsAt,
  endsAt: liveClass.endsAt,
  minutes: (liveClass.endsAt - liveClass.startsAt) / 60_000,
  meetingUrl: liveClass.meetingUrl,
});

// Every search includes the logged-in user, so the class of someone else is "not found".
export const ownClass = (req) => ({ _id: readId(req.params.id, notFound()), instructor: req.user._id });

// The same, but only before it starts. After that, nobody may change what the students came to.
const ownWaiting = (req) => ({ ...ownClass(req), startsAt: { $gt: new Date() } });

const refusal = async (req) =>
  (await LiveClass.exists(ownClass(req)))
    ? new HttpError(409, 'This class has already started, so it cannot be changed')
    : notFound();

// Refuses a class while the instructor teaches another one. except: the class that is being changed.
async function checkFree(instructor, { startsAt, endsAt }, except) {
  const other = await LiveClass.exists({
    instructor,
    _id: { $ne: except },
    startsAt: { $lt: endsAt },
    endsAt: { $gt: startsAt },
  });
  if (other) throw busyThen();
}

async function checkGroup(group, course) {
  if (group && !(await Group.exists({ _id: group, course }))) {
    throw new HttpError(400, 'Please check the form', { group: 'Choose a group from the list' });
  }
}

// Two requests at once can both pass checkFree. The index of the model refuses the second one.
const refuseDuplicate = (error) => {
  throw error.code === DUPLICATE_KEY ? busyThen() : error;
};

// The coming classes with the next one first, then the last ones that ended.
export async function listLiveClasses(req, res) {
  const instructor = req.user._id;
  const now = new Date();
  const courses = await Course.find({ instructor }).select('title').sort({ title: 1, _id: 1 });
  const [coming, past, groups] = await Promise.all([
    LiveClass.find({ instructor, endsAt: { $gt: now } }).sort({ startsAt: 1 }).populate(WITH_COURSE),
    LiveClass.find({ instructor, endsAt: { $lte: now } }).sort({ startsAt: -1 }).limit(PAST_SHOWN).populate(WITH_COURSE),
    Group.find({ course: { $in: courses } }).sort({ key: 1 }),
  ]);
  res.json({
    classes: [...coming, ...past].map(classView),
    courses: courses.map(({ _id, id, title }) => ({
      id,
      title,
      groups: groups.filter(({ course }) => course.equals(_id)).map((group) => ({ id: group.id, name: group.name })),
    })),
    rules: LIVE_CLASS_RULES,
  });
}

export async function addLiveClass(req, res) {
  const instructor = req.user._id;
  const course = parseLiveClassCourse(req.body);
  const details = { ...parseLiveClass(req.body), group: parseLiveClassGroup(req.body) };
  if (!(await Course.exists({ _id: course, instructor }))) {
    throw new HttpError(400, 'Please check the form', { course: 'Choose a course from the list' });
  }
  await checkGroup(details.group, course);
  const { maxUpcoming } = LIVE_CLASS_RULES;
  if ((await LiveClass.countDocuments({ instructor, endsAt: { $gt: new Date() } })) >= maxUpcoming) {
    throw new HttpError(409, `You can have up to ${maxUpcoming} upcoming classes`);
  }
  await checkFree(instructor, details);

  const liveClass = await LiveClass.create({ ...details, course, instructor }).catch(refuseDuplicate);
  res.status(201).json({ liveClass: classView(await liveClass.populate(WITH_COURSE)) });
}

export async function changeLiveClass(req, res) {
  const own = ownWaiting(req);
  const before = await LiveClass.findOne(own).select('startsAt course');
  if (!before) throw await refusal(req);
  const details = { ...parseLiveClass(req.body), group: parseLiveClassGroup(req.body) };
  await checkGroup(details.group, before.course);
  await checkFree(own.instructor, details, own._id);

  const liveClass = await LiveClass.findOneAndUpdate(
    own,
    { $set: details },
    { returnDocument: 'after', runValidators: true },
  )
    .populate(WITH_COURSE)
    .catch(refuseDuplicate);
  if (!liveClass) throw await refusal(req);
  // Who joined early came to the old time. The students get a new reminder for the new one.
  if (liveClass.startsAt.getTime() !== before.startsAt.getTime()) {
    await Promise.all([Attendance, Notification].map((model) => model.deleteMany({ liveClass: own._id })));
  } else if (details.group) {
    // The class may have been for others before.
    const students = await Enrollment.distinct('user', audienceOf({ course: before.course, group: details.group }));
    await Promise.all([
      Attendance.deleteMany({ liveClass: own._id, student: { $nin: students } }),
      Notification.deleteMany({ liveClass: own._id, user: { $nin: students } }),
    ]);
  }
  res.json({ liveClass: classView(liveClass) });
}

export async function deleteLiveClass(req, res) {
  const own = ownWaiting(req);
  const { deletedCount } = await LiveClass.deleteOne(own);
  if (deletedCount === 0) throw await refusal(req);
  const models = [Attendance, ClassQuestion, Notification];
  await Promise.all(models.map((model) => model.deleteMany({ liveClass: own._id })));
  res.json({ deleted: true });
}
