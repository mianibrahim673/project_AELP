import { Router } from 'express';
import {
  confirmStaffLogin,
  currentStaff,
  loginStaff,
  logoutStaff,
  openStaffLink,
  requestStaffPassword,
  setStaffPassword,
} from '../controllers/staffAuthController.js';
import { limitRequests } from '../middleware/limitRequests.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireStaff } from '../middleware/requireStaff.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Login for staff. It never opens the account of a user, and /api/auth never opens one of staff.
export function createStaffRouter({ authLimit = 20 } = {}) {
  const router = Router();
  const limiter = () => limitRequests(authLimit);
  router.use(requireDatabase);

  router.post('/login', limiter(), asyncHandler(loginStaff));
  router.post('/login/code', limiter(), asyncHandler(confirmStaffLogin));
  router.post('/logout', logoutStaff);
  router.get('/me', requireStaff, currentStaff);

  router.post('/forgot-password', limiter(), asyncHandler(requestStaffPassword));
  router.post('/link', limiter(), asyncHandler(openStaffLink));
  router.post('/set-password', limiter(), asyncHandler(setStaffPassword));

  return router;
}
