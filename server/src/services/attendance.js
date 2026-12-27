import { LIVE_CLASS_RULES } from '../config/liveClasses.js';
import Attendance from '../models/Attendance.js';
import Enrollment from '../models/Enrollment.js';
import { audienceOf } from './classAudience.js';

const byName = new Intl.Collator('en', { sensitivity: 'base' });

// Who came to a class: [{ id, name, joinedAt, status }], sorted by name.
// status: present, late, absent, or waiting while the class has not ended and the student may still come.
export async function listAttendance({ _id, course, group, startsAt, endsAt }, now = new Date()) {
  const [enrollments, joins] = await Promise.all([
    // Who enrolled, or came into the group, after the start could not have been there from the start,
    // so is not absent.
    Enrollment.find({
      ...audienceOf({ course, group }),
      createdAt: { $lte: startsAt },
      ...(group && { groupedAt: { $lte: startsAt } }),
    })
     .select('user').populate('user', 'fullName'),
    Attendance.find({ liveClass: _id }).populate('student', 'fullName'),
  ]);
  const lateFrom = startsAt.getTime() + LIVE_CLASS_RULES.lateAfterMinutes * 60_000;
  const row = (user, status, joinedAt = null) => ({
    id: user.id,
    name: user.fullName,
    joinedAt,
    status,
  });

  // A deleted account has no name any more, so it is not in the list.
  const joined = joins
    .filter(({ student }) => student)
    .map(({ student, joinedAt }) => row(student, joinedAt.getTime() > lateFrom ? 'late' : 'present', joinedAt));
  const came = new Set(joined.map(({ id }) => id));
  const missing = enrollments
    .filter(({ user }) => user && !came.has(user.id))
    .map(({ user }) => row(user, now < endsAt ? 'waiting' : 'absent'));
  return [...joined, ...missing].sort((a, b) => byName.compare(a.name, b.name) || (a.id < b.id ? -1 : 1));
}
