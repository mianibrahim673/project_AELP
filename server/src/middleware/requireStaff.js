import { STAFF_AREAS } from '../config/staff.js';
import Staff from '../models/Staff.js';
import { readStaffSession } from '../services/staffSession.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';

// Put this before every route for staff. The staff member is then in req.staff.
export const requireStaff = asyncHandler(async (req, res, next) => {
  const session = readStaffSession(req);
  // Read from the database each time, so a changed role or a turned off account counts at once.
  const staff = session && (await Staff.findOne({ _id: session.staffId, status: 'active' }));
  if (!staff || staff.sessionVersion !== session.version) throw new HttpError(401, 'Please log in');
  req.staff = staff;
  next();
});

// Put this after requireStaff, for example requireArea('refunds'). The areas are in config/staff.js.
export const requireArea = (area) => (req, res, next) =>
  next(STAFF_AREAS[req.staff.role].includes(area) ? undefined : new HttpError(403, 'Your role does not allow this'));
