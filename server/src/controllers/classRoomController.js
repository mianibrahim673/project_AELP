import { LIVE_CLASS_RULES } from '../config/liveClasses.js';
import Attendance from '../models/Attendance.js';
import Group from '../models/Group.js';
import LiveClass from '../models/LiveClass.js';
import User from '../models/User.js';
import { isFor } from '../services/classAudience.js';
import { askQuestion, listQuestions } from '../services/classQuestions.js';
import { findEnrolledCourse } from '../services/enrollment.js';
import { HttpError } from '../utils/httpError.js';
import { parseQuestion } from '../validators/liveClass.js';
import { sendVideoFile } from './courseFiles.js';
import { notFound } from './liveClassController.js';
import { readId } from './ownCourse.js';
import { recordingNotFound } from './recordingController.js';

const DUPLICATE_KEY = 11000;

// The moment when "Join" opens.
export const opensAt = ({ startsAt }) => new Date(startsAt.getTime() - LIVE_CLASS_RULES.joinEarlyMinutes * 60_000);

// The class and its course. For everyone who is not enrolled, or who is
// in another group, the class does not exist.
async function findClass(req) {
  const liveClass = await LiveClass.findById(readId(req.params.id, notFound()));
  const found = liveClass && (await findEnrolledCourse(req.user._id, liveClass.course));
  if (!found || !isFor(liveClass, found.enrollment)) throw notFound();
  return { liveClass, course: found.course };
}

export async function openClass(req, res) {
  const { liveClass, course } = await findClass(req);
  const { id, title, startsAt, endsAt } = liveClass;
  const [instructor, joined, group] = await Promise.all([
    User.findById(liveClass.instructor).select('fullName'),
    Attendance.exists({ liveClass: id, student: req.user._id }),
    liveClass.group && Group.findById(liveClass.group),
  ]);
  res.json({
    liveClass: {
      id,
      title,
      course: { id: course.id, title: course.title },
      instructor: instructor?.fullName ?? 'Deleted account',
      // The name of the group, or null when the class is for everyone.
      group: group?.name ?? null,
      startsAt,
      endsAt,
      minutes: (endsAt - startsAt) / 60_000,
      opensAt: opensAt(liveClass),
      joined: Boolean(joined),
      hasRecording: Boolean(liveClass.recording?.shared),
    },
    // The clock of the student's computer can be wrong.
    now: new Date(),
  });
}

// Only a recording that the instructor shares.
export async function playClassRecording(req, res) {
  const { liveClass } = await findClass(req);
  const { recording } = liveClass;
  await sendVideoFile(res, recording?.shared && recording.file, recordingNotFound);
}

// Joining and asking are possible from a few minutes before the class until its end.
function checkOpen(liveClass, now) {
  if (now < opensAt(liveClass)) {
    throw new HttpError(409, `The class opens ${LIVE_CLASS_RULES.joinEarlyMinutes} minutes before it starts`);
  }
  if (now >= liveClass.endsAt) throw new HttpError(409, 'This class has ended');
}

// Only this answer has the link of the meeting, and only while the class is open.
export async function joinClass(req, res) {
  const { liveClass } = await findClass(req);
  const now = new Date();
  checkOpen(liveClass, now);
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

// All students that the class is for see the questions, also after the class.
const sendQuestions = async (req, res, liveClass) =>
  res.json({ questions: await listQuestions(liveClass._id, req.user._id) });

export async function openClassQuestions(req, res) {
  const { liveClass } = await findClass(req);
  await sendQuestions(req, res, liveClass);
}

export async function askClassQuestion(req, res) {
  const question = parseQuestion(req.body);
  const { liveClass } = await findClass(req);
  checkOpen(liveClass, new Date());
  await askQuestion(liveClass._id, req.user._id, question);
  await sendQuestions(req, res, liveClass);
}
