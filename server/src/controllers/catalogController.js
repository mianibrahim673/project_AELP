import Course from '../models/Course.js';
import { searchCourses } from '../services/courseSearch.js';
import { storage } from '../services/storage.js';
import { parseCatalog } from '../validators/catalog.js';
import { categoryView } from './courseController.js';

const PAGE_SIZE = 12;
const WITH_NAMES = [
  { path: 'category', select: 'name' },
  { path: 'instructor', select: 'fullName' },
];

// What everyone may see of a published course. Never its files or the changes that wait.
export const catalogView = (course) => ({
  id: course.id,
  title: course.title,
  instructor: course.instructor?.fullName ?? 'Deleted account',
  category: categoryView(course.category),
  level: course.level,
  coverUrl: storage.url(course.cover),
  price: course.price,
  // Reviews do not exist yet, so no course has a rating.
  rating: null,
});

// For everyone, also without an account. The newest course is first.
export async function listCatalog(req, res) {
  const { text, page } = parseCatalog(req.query);
  const search = await searchCourses(text);
  const [courses, total] = await Promise.all([
    Course.find(search)
      .select('title instructor category level cover price')
      .sort({ _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate(WITH_NAMES),
    Course.countDocuments(search),
  ]);
  res.json({ courses: courses.map(catalogView), total, hasMore: page * PAGE_SIZE < total });
}
