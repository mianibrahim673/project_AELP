import Course from '../models/Course.js';
import InstructorProfile from '../models/InstructorProfile.js';
import { searchCourses } from '../services/courseSearch.js';
import { visibleCourses } from '../services/courseVisibility.js';
import { storage } from '../services/storage.js';
import { parseCatalog } from '../validators/catalog.js';
import { categoryView } from './courseController.js';
import { notFound, readId } from './ownCourse.js';
import { publicInstructorView } from './profileController.js';

const PAGE_SIZE = 12;
const RELATED = 3;
const CARD_FIELDS = 'title instructor category level cover price rating';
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
  rating: course.rating,
});

// For everyone, also without an account. The newest course is first.
export async function listCatalog(req, res) {
  const { page, ...wanted } = parseCatalog(req.query);
  const search = await searchCourses(wanted);
  const [courses, total] = await Promise.all([
    Course.find(search)
      .select(CARD_FIELDS)
      .sort({ _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate(WITH_NAMES),
    Course.countDocuments(search),
  ]);
  res.json({ courses: courses.map(catalogView), total, hasMore: page * PAGE_SIZE < total });
}

// The titles of the lessons are public, but their videos and the files are not.
const outlineLesson = ({ id, title, section, duration, availableFrom }) => ({
  id,
  title,
  section: section.toString(),
  duration,
  availableFrom,
});

// Everything that a student can read before enrolling.
export async function openCatalogCourse(req, res) {
  const _id = readId(req.params.id, notFound());
  const course = await Course.findOne({ _id, ...visibleCourses() }).populate([
    WITH_NAMES[0],
    { path: 'instructor', select: 'fullName photo' },
  ]);
  if (!course) throw notFound();

  const { category, instructor } = course;
  const [profile, related] = await Promise.all([
    instructor && InstructorProfile.findOne({ user: instructor._id }),
    category
      ? Course.find({ ...visibleCourses(), _id: { $ne: _id }, category: category._id })
          .select(CARD_FIELDS)
          .sort({ _id: -1 })
          .limit(RELATED)
          .populate(WITH_NAMES)
      : [],
  ]);
  res.json({
    course: {
      ...catalogView(course),
      instructor: instructor && publicInstructorView(instructor, profile),
      description: course.description,
      outcomes: course.outcomes,
      sections: course.sections.map(({ id, title }) => ({ id, title })),
      lessons: course.lessons.map(outlineLesson),
      files: course.resources.length,
    },
    related: related.map(catalogView),
  });
}
