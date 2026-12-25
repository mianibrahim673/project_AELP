import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { endSession, startSession } from '../services/session.js';
import { HttpError } from '../utils/httpError.js';
import { publicUser } from '../utils/publicUser.js';
import { parseLogin } from '../validators/auth.js';

// Compared when the email is unknown, so that answer takes as long as a wrong password.
const unusedHash = bcrypt.hash(randomUUID(), 12);

export async function login(req, res) {
  const { email, password, rememberMe } = parseLogin(req.body);

  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? (await unusedHash));
  // The same answer for both cases, so nobody can test which emails have an account.
  if (!user || !matches) throw new HttpError(401, 'Email or password is wrong');

  // Told only to someone who knows the password.
  if (!user.emailVerified) {
    throw new HttpError(403, 'Please verify your email first', undefined, 'EMAIL_NOT_VERIFIED');
  }

  startSession(res, user.id, rememberMe);
  res.json({ user: publicUser(user) });
}

export function logout(req, res) {
  endSession(res);
  res.status(204).end();
}

export function currentUser(req, res) {
  res.json({ user: publicUser(req.user) });
}
