import jwt from 'jsonwebtoken';
import { HttpError } from '../utils/httpError.js';

const COOKIE_NAME = 'session';
const PLACEHOLDER = 'replace-with-a-long-random-text';
const MIN_SECRET_LENGTH = 32;
const DAY_SECONDS = 24 * 60 * 60;
const REMEMBER_DAYS = 30;

// Anyone who knows the secret can log in as anyone, so a missing or weak one stops all sessions.
export function readSecret() {
  const secret = process.env.JWT_SECRET ?? '';
  if (secret === PLACEHOLDER || secret.length < MIN_SECRET_LENGTH) {
    console.error(`JWT_SECRET must be your own random text of at least ${MIN_SECRET_LENGTH} characters.`);
    throw new HttpError(503, 'Login is not set up on this server yet.');
  }
  return secret;
}

export const cookieOptions = () => ({
  httpOnly: true, // page scripts cannot read it
  sameSite: 'lax', // other websites cannot send requests with it
  secure: process.env.NODE_ENV === 'production', // https only, once deployed
  path: '/api',
});

export function startSession(res, user, rememberMe) {
  const seconds = (rememberMe ? REMEMBER_DAYS : 1) * DAY_SECONDS;
  const token = jwt.sign({ version: user.sessionVersion }, readSecret(), {
    subject: user.id,
    expiresIn: seconds,
    algorithm: 'HS256',
  });

  // Without maxAge the browser forgets the cookie when it closes.
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), ...(rememberMe && { maxAge: seconds * 1000 }) });
}

export function endSession(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}

// Returns the user id and session version, or null when the cookie is missing, changed or expired.
export function readSession(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;

  const secret = readSecret();
  try {
    // Sessions from before versions existed count as version 0, like the accounts of that time.
    const { sub, version = 0 } = jwt.verify(token, secret, { algorithms: ['HS256'] });
    return { userId: sub, version };
  } catch {
    return null;
  }
}
