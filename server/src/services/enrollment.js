import { CHECKED_STATUSES } from '../config/courses.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';

// The enrollment of a student and its course, or null. An unpublished course stays open for its students,
// because it only is hidden from new ones.
export async function findEnrolledCourse(user, course) {
  const enrollment = await Enrollment.findOne({ user, course });
  const found = enrollment && (await Course.findOne({ _id: course, status: { $in: CHECKED_STATUSES } }));
  return found && { enrollment, course: found };
}

// How many students each course has: a Map from course id (text) to number. A course without
// students is not in it.
export async function countStudents(courses) {
  const counts = await Enrollment.aggregate([
    { $match: { course: { $in: courses } } },
    { $group: { _id: '$course', students: { $sum: 1 } } },
  ]);
  return new Map(counts.map(({ _id, students }) => [_id.toString(), students]));
}
