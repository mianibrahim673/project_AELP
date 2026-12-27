// The website gets these from the server, so they are only here.
export const LIVE_CLASS_RULES = {
  // The lengths to choose from.
  minutes: [30, 45, 60, 90, 120, 180],
  // Students can join, and the instructor can start, this long before the class.
  joinEarlyMinutes: 15,
  // Who joins later than this after the start is late.
  lateAfterMinutes: 10,
  maxDaysAhead: 365,
  maxUpcoming: 100,
};

// The questions of one class. maxEach: for each student. shown: only the last ones are sent.
export const QUESTION_RULES = { minLength: 3, maxLength: 500, maxEach: 20, shown: 300 };
