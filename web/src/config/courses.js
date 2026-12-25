// The same values are in server/src/config/courses.js.
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

// In the order of the filters. tone: the colour of the badge.
export const COURSE_STATUSES = [
  { value: 'published', label: 'Published', tone: 'green' },
  { value: 'draft', label: 'Draft', tone: 'neutral' },
  { value: 'review', label: 'In review', tone: 'gold' },
];

// The steps of creating a course. A step without ready is shown as "Coming soon".
export const COURSE_STEPS = [
  { label: 'Course info', ready: true },
  { label: 'Lessons' },
  { label: 'Resources' },
  { label: 'Price and publish' },
];
