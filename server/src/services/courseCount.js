import Course from '../models/Course.js';

// How many courses each category has: a Map from category id (text) to number. A category without
// courses is not in it. Drafts count too, because they also need their category.
export async function countCoursesByCategory() {
  const counts = await Course.aggregate([{ $group: { _id: '$category', courses: { $sum: 1 } } }]);
  return new Map(counts.map(({ _id, courses }) => [_id.toString(), courses]));
}
