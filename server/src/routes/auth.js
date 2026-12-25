import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { register, resendCode, verifyEmail } from '../controllers/authController.js';
import { requestPasswordReset, resetPassword } from '../controllers/passwordController.js';
import { currentUser, login, logout } from '../controllers/sessionController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// authLimit: how many requests one address may send to each limited route in 15 minutes.
export function createAuthRouter({ authLimit = 20 } = {}) {
  const router = Router();
  const limiter = () =>
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: authLimit,
      standardHeaders: true,
      legacyHeaders: false,
      message: { message: 'Too many tries. Please wait a few minutes.' },
    });

  router.post('/register', limiter(), requireDatabase, asyncHandler(register));
  router.post('/verify-email', limiter(), requireDatabase, asyncHandler(verifyEmail));
  router.post('/resend-code', limiter(), requireDatabase, asyncHandler(resendCode));

  router.post('/forgot-password', limiter(), requireDatabase, asyncHandler(requestPasswordReset));
  router.post('/reset-password', limiter(), requireDatabase, asyncHandler(resetPassword));

  router.post('/login', limiter(), requireDatabase, asyncHandler(login));
  router.post('/logout', logout);
  router.get('/me', requireDatabase, requireAuth, currentUser);

  return router;
}
