import { rateLimit } from 'express-rate-limit';

// How many requests one address may send to a route in 15 minutes.
export const limitRequests = (limit) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many tries. Please wait a few minutes.' },
  });
