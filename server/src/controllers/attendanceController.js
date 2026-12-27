import { LIVE_CLASS_RULES } from '../config/liveClasses.js';
import LiveClass from '../models/LiveClass.js';
import { listAttendance } from '../services/attendance.js';
import { toCsv } from '../utils/csv.js';
import { clockInPakistan, today } from '../utils/day.js';
import { classView, notFound, ownClass, WITH_COURSE } from './liveClassController.js';

const STATUS_TEXT = { present: 'Present', late: 'Late', absent: 'Absent', waiting: 'Not joined yet' };

async function findOwn(req) {
  const liveClass = await LiveClass.findOne(ownClass(req));
  if (!liveClass) throw notFound();
  return liveClass;
}

export async function openAttendance(req, res) {
  const liveClass = await findOwn(req);
  const now = new Date();
  const students = await listAttendance(liveClass, now);
  res.json({
    liveClass: classView(await liveClass.populate(WITH_COURSE)),
    hasEnded: now >= liveClass.endsAt,
    lateAfterMinutes: LIVE_CLASS_RULES.lateAfterMinutes,
    students,
  });
}

// The same list as a file for Excel.
export async function exportAttendance(req, res) {
  const liveClass = await findOwn(req);
  const students = await listAttendance(liveClass);
  const rows = students.map(({ name, joinedAt, status }) => [
    name,
    joinedAt ? `${today(joinedAt)} ${clockInPakistan(joinedAt)}` : '',
    STATUS_TEXT[status],
  ]);
  res.attachment(`attendance-${today(liveClass.startsAt)}.csv`).set('Cache-Control', 'private, no-store');
  res.send(toCsv([['Student', 'Joined (Pakistan time)', 'Status'], ...rows]));
}
