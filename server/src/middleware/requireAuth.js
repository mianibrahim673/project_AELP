import User from '../models/User.js';
import { readSession } from '../services/session.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';

// Put this before every route that needs a logged-in user. The user is then in req.user.
export const requireAuth = asyncHandler(async (req, res, next) => {
  const session = readSession(req);
  // Read from the database each time, so deleted accounts and changed roles count at once.
  const user = session && (await User.findOne({ _id: session.userId, emailVerified: true }));
  // The version differs when the password was reset after this session started.
  if (!user || user.sessionVersion !== session.version) throw new HttpError(401, 'Please log in');

  req.user = user;
  next();
});
