// The same values are in server/src/config/courses.js.
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

// The filters of the course search. The value goes to the server: "free", "paid" or the highest price.
export const PRICE_FILTERS = [
  { value: 'free', label: 'Free' },
  { value: 'paid', label: 'Paid' },
  { value: '1000', label: 'Up to Rs 1,000' },
  { value: '2500', label: 'Up to Rs 2,500' },
  { value: '5000', label: 'Up to Rs 5,000' },
];
export const RATING_FILTERS = [
  { value: '4', label: '4 stars and up' },
  { value: '3', label: '3 stars and up' },
  { value: '2', label: '2 stars and up' },
];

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
