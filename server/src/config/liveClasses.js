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

// The recordings. maxTotalMegabytes: all recordings of one instructor together.
export const RECORDING_RULES = { types: ['mp4'], maxMegabytes: 500, maxTotalMegabytes: 5000 };

// Reminders before a class. The email provider sends 300 emails a day for free. The rest is for the
// codes that users need to sign up or to choose a new password.
export const REMINDER_RULES = { beforeMinutes: 60, everySeconds: 60, maxEmailsPerDay: 200 };

// The questions of one class. maxEach: for each student. shown: only the last ones are sent.
export const QUESTION_RULES = { minLength: 3, maxLength: 500, maxEach: 20, shown: 300 };
