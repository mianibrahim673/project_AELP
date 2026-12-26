// The same values are in server/src/config/courses.js.
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

// In the order of the filters. tone: the colour of the badge.
export const COURSE_STATUSES = [
  { value: 'published', label: 'Published', tone: 'green' },
  { value: 'draft', label: 'Draft', tone: 'neutral' },
  { value: 'review', label: 'In review', tone: 'gold' },
  { value: 'unpublished', label: 'Unpublished', tone: 'red' },
];

// An admin has checked these once. Only their information and price can still change.
export const CHECKED_STATUSES = ['published', 'unpublished'];

// The steps of creating a course. A step without ready is shown as "Coming soon".
// path: what comes after the address of the course.
export const COURSE_STEPS = [
  { label: 'Course info', ready: true, path: '' },
  { label: 'Lessons', ready: true, path: '/lessons' },
  { label: 'Resources', ready: true, path: '/resources' },
  { label: 'Price and publish', ready: true, path: '/price' },
];
