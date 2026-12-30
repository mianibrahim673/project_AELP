import jwt from 'jsonwebtoken';
import { cookieOptions, readSecret } from './session.js';

// The session of a staff member has its own cookie. It ends after 12 hours, and there is no "Remember me".
const COOKIE_NAME = 'staff_session';
const SECONDS = 12 * 60 * 60;
const AUDIENCE = 'staff';

const options = () => ({ ...cookieOptions(), sameSite: 'strict' });

export function startStaffSession(res, staff) {
  const token = jwt.sign({ version: staff.sessionVersion }, readSecret(), {
    ...{ subject: staff.id, audience: AUDIENCE, expiresIn: SECONDS, algorithm: 'HS256' },
  });
  // Without maxAge the browser forgets the cookie when it closes.
  res.cookie(COOKIE_NAME, token, options());
}

export const endStaffSession = (res) => res.clearCookie(COOKIE_NAME, options());

// Returns the staff id and session version, or null. The session of a user has no audience, so it never
// works here.
export function readStaffSession(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  const secret = readSecret();
  try {
    const { sub, version } = jwt.verify(token, secret, { algorithms: ['HS256'], audience: AUDIENCE });
    return { staffId: sub, version };
  } catch {
    return null;
  }
}
