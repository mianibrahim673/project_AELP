import { HttpError } from '../utils/httpError.js';

// Put this after requireAuth, for example requireRole('instructor').
export const requireRole = (role) => (req, res, next) =>
  next(req.user.roles.includes(role) ? undefined : new HttpError(403, `Only the ${role} role can do this`));
