import { LIVE_CLASS_RULES } from '../config/liveClasses.js';
import Attendance from '../models/Attendance.js';
import LiveClass from '../models/LiveClass.js';
import User from '../models/User.js';
import { findEnrolledCourse } from '../services/enrollment.js';
import { HttpError } from '../utils/httpError.js';
import { readId } from './ownCourse.js';

const DUPLICATE_KEY = 11000;
const notFound = () => new HttpError(404, 'Live class not found');

// The moment when "Join" opens.
export const opensAt = ({ startsAt }) => new Date(startsAt.getTime() - LIVE_CLASS_RULES.joinEarlyMinutes * 60_000);

// The class and its course. For everyone who is not enrolled, the class does not exist.
async function findClass(req) {
  const liveClass = await LiveClass.findById(readId(req.params.id, notFound()));
  const found = liveClass && (await findEnrolledCourse(req.user._id, liveClass.course));
  if (!found) throw notFound();
  return { liveClass, course: found.course };
}

export async function openClass(req, res) {
  const { liveClass, course } = await findClass(req);
  const { id, title, startsAt, endsAt } = liveClass;
  const [instructor, joined] = await Promise.all([
    User.findById(liveClass.instructor).select('fullName'),
    Attendance.exists({ liveClass: id, student: req.user._id }),
  ]);
  res.json({
    liveClass: {
      id,
      title,
      course: { id: course.id, title: course.title },
      instructor: instructor?.fullName ?? 'Deleted account',
      startsAt,
      endsAt,
      minutes: (endsAt - startsAt) / 60_000,
      opensAt: opensAt(liveClass),
      joined: Boolean(joined),
    },
    // The clock of the student's computer can be wrong.
    now: new Date(),
  });
}

// Only this answer has the link of the meeting, and only while the class is open.
export async function joinClass(req, res) {
  const { liveClass } = await findClass(req);
  const now = new Date();
  if (now < opensAt(liveClass)) {
    throw new HttpError(409, `You can join ${LIVE_CLASS_RULES.joinEarlyMinutes} minutes before the class starts`);
  }
  if (now >= liveClass.endsAt) throw new HttpError(409, 'This class has ended');
  try {
    await Attendance.updateOne(
      { liveClass: liveClass._id, student: req.user._id },
      { $setOnInsert: { joinedAt: now } },
      { upsert: true },
    );
  } catch (error) {
    // Two clicks at the same moment. The first one is saved.
    if (error.code !== DUPLICATE_KEY) throw error;
  }
  res.json({ meetingUrl: liveClass.meetingUrl });
}
