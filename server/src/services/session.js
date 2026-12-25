import jwt from 'jsonwebtoken';
import { HttpError } from '../utils/httpError.js';

const COOKIE_NAME = 'session';
const PLACEHOLDER = 'replace-with-a-long-random-text';
const MIN_SECRET_LENGTH = 32;
const DAY_SECONDS = 24 * 60 * 60;
const REMEMBER_DAYS = 30;

// Anyone who knows the secret can log in as anyone, so a missing or weak one stops all sessions.
function readSecret() {
  const secret = process.env.JWT_SECRET ?? '';
  if (secret === PLACEHOLDER || secret.length < MIN_SECRET_LENGTH) {
    console.error(`JWT_SECRET must be your own random text of at least ${MIN_SECRET_LENGTH} characters.`);
    throw new HttpError(503, 'Login is not set up on this server yet.');
  }
  return secret;
}

const cookieOptions = () => ({
  httpOnly: true, // page scripts cannot read it
  sameSite: 'lax', // other websites cannot send requests with it
  secure: process.env.NODE_ENV === 'production', // https only, once deployed
  path: '/api',
});

export function startSession(res, userId, rememberMe) {
  const seconds = (rememberMe ? REMEMBER_DAYS : 1) * DAY_SECONDS;
  const token = jwt.sign({}, readSecret(), { subject: String(userId), expiresIn: seconds, algorithm: 'HS256' });

  // Without maxAge the browser forgets the cookie when it closes.
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), ...(rememberMe && { maxAge: seconds * 1000 }) });
}

export function endSession(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}

// Returns the user id, or null when the cookie is missing, changed or expired.
export function readSession(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;

  const secret = readSecret();
  try {
    return jwt.verify(token, secret, { algorithms: ['HS256'] }).sub;
  } catch {
    return null;
  }
}
