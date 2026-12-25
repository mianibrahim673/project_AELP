import User from '../models/User.js';
import { readSession } from '../services/session.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';

// Put this before every route that needs a logged-in user. The user is then in req.user.
export const requireAuth = asyncHandler(async (req, res, next) => {
  const userId = readSession(req);
  // Read from the database each time, so deleted accounts and changed roles count at once.
  const user = userId && (await User.findOne({ _id: userId, emailVerified: true }));
  if (!user) throw new HttpError(401, 'Please log in');

  req.user = user;
  next();
});
