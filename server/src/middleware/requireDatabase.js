import { isDatabaseConnected } from '../config/db.js';
import { HttpError } from '../utils/httpError.js';

// Answers at once instead of leaving the user waiting when the database is down.
export function requireDatabase(req, res, next) {
  next(isDatabaseConnected() ? undefined : new HttpError(503, 'The database is not connected. Please try again later.'));
}
