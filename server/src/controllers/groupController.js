import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Group from '../models/Group.js';
import LiveClass from '../models/LiveClass.js';
import Notification from '../models/Notification.js';
import { classesFor } from '../services/classAudience.js';
import { HttpError } from '../utils/httpError.js';
import { text } from '../utils/text.js';
import { isId } from '../validators/fields.js';
import { parseGroup } from '../validators/group.js';
import { sendCourseStudents } from './courseStudentsController.js';
import { notFound, ownCourse, readId } from './ownCourse.js';

// The groups inside one course. Every answer has the students and the groups after the change.

const MAX_GROUPS = 20;
const DUPLICATE_KEY = 11000;
const groupNotFound = () => new HttpError(404, 'Group not found');

async function findOwnCourse(req) {
  const course = await Course.findOne(ownCourse(req)).select('_id');
  if (!course) throw notFound();
  return course._id;
}

const refuseDuplicate = (error) => {
  if (error.code !== DUPLICATE_KEY) throw error;
  throw new HttpError(409, 'Please check the form', { name: 'This course has a group with this name' });
};

export async function addGroup(req, res) {
  const course = await findOwnCourse(req);
  const details = parseGroup(req.body);
  if ((await Group.countDocuments({ course })) >= MAX_GROUPS) {
    throw new HttpError(409, `A course can have up to ${MAX_GROUPS} groups`);
  }
  await Group.create({ ...details, course }).catch(refuseDuplicate);
  res.status(201);
  await sendCourseStudents(req, res);
}

export async function renameGroup(req, res) {
  const course = await findOwnCourse(req);
  const _id = readId(req.params.groupId, groupNotFound());
  const { matchedCount } = await Group.updateOne({ _id, course }, parseGroup(req.body)).catch(refuseDuplicate);
  if (matchedCount === 0) throw groupNotFound();
  await sendCourseStudents(req, res);
}

// Not when it has classes. Without the group, nobody would know who they were for.
export async function deleteGroup(req, res) {
  const course = await findOwnCourse(req);
  const _id = readId(req.params.groupId, groupNotFound());
  if (await LiveClass.exists({ course, group: _id })) {
    throw new HttpError(409, 'This group has live classes, so it cannot be deleted. You can rename it.');
  }
  const { deletedCount } = await Group.deleteOne({ _id, course });
  if (deletedCount === 0) throw groupNotFound();
  await Enrollment.updateMany({ course, group: _id }, { group: null, groupedAt: null });
  await sendCourseStudents(req, res);
}

// Puts one student in a group, or in none. The student leaves the old group with that.
export async function moveStudent(req, res) {
  const course = await findOwnCourse(req);
  const _id = readId(req.params.enrollmentId, new HttpError(404, 'Student not found'));
  const wanted = text(req.body?.group);
  const group = isId(wanted) ? await Group.findOne({ _id: wanted, course }) : null;
  if (wanted && !group) throw groupNotFound();

  const enrollment = await Enrollment.findOne({ _id, course }).select('user course group');
  if (!enrollment) throw new HttpError(404, 'Student not found');
  if (String(enrollment.group) !== String(group?._id ?? null)) {
    enrollment.group = group?._id ?? null;
    enrollment.groupedAt = group && new Date();
    await enrollment.save();
    // The reminders of classes that are not for this student any more.
    const others = await LiveClass.distinct('_id', { course, $nor: [classesFor(enrollment)] });
    await Notification.deleteMany({ user: enrollment.user, liveClass: { $in: others } });
  }
  await sendCourseStudents(req, res);
}
