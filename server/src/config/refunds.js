// When a student can ask for a refund of a course. The website gets these from the server.
export const REFUND_RULES = {
  withinDays: 7,
  // Only with less than this part of the lessons done.
  belowPercent: 30,
};

// Why a student wants the money back. The website has the same values in config/wallet.js.
export const REFUND_REASONS = ['expected', 'videos', 'mistake', 'other'];
