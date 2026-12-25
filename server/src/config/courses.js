// The same values are in web/src/config/courses.js.
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

// draft: only its instructor sees it. review: waits for an admin. published: students see it.
export const COURSE_STATUSES = ['draft', 'review', 'published'];

// In whole rupees. The website gets these from the server, so they are only here.
// feePercent is an example. Nobody has decided the real fee, and no real payment is taken.
export const PRICE_RULES = { minPrice: 100, maxPrice: 100_000, feePercent: 10 };

// The files of one course. The website gets these from the server too.
export const RESOURCE_RULES = {
  types: ['pdf', 'docx', 'pptx', 'zip'],
  maxMegabytes: 50,
  maxFiles: 30,
  maxTotalMegabytes: 500,
};

// The sections and video lessons of one course. The website gets these from the server too.
export const LESSON_RULES = {
  types: ['mp4'],
  maxMegabytes: 500,
  maxTotalMegabytes: 5000,
  maxSections: 20,
  maxLessons: 50,
};
