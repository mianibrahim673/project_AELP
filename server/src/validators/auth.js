import { SIGNUP_ROLES } from '../config/roles.js';
import { HttpError } from '../utils/httpError.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_PATTERN = /^\d{6}$/;

// Anything that is not text becomes empty, so objects can never reach a database query.
const text = (value) => (typeof value === 'string' ? value.trim() : '');

function readEmail(body) {
  const email = text(body?.email).toLowerCase();
  return email.length <= 254 && EMAIL_PATTERN.test(email) ? email : null;
}

function passwordProblem(password) {
  if (password.length < 8) return 'Use at least 8 characters';
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) return 'Use at least one letter and one number';
  // bcrypt ignores everything after 72 bytes.
  if (Buffer.byteLength(password) > 72) return 'This password is too long';
  return null;
}

export function parseRegistration(body) {
  const fields = {};
  const fullName = text(body?.fullName);
  const email = readEmail(body);
  const password = typeof body?.password === 'string' ? body.password : '';
  const role = text(body?.role);
  const mainInterest = text(body?.mainInterest);

  if (fullName.length < 2 || fullName.length > 80) fields.fullName = 'Enter your full name';
  if (!email) fields.email = 'Enter a valid email address';
  const problem = passwordProblem(password);
  if (problem) fields.password = problem;
  if (!SIGNUP_ROLES.includes(role)) fields.role = 'Choose one of the available roles';
  if (mainInterest.length > 60) fields.mainInterest = 'This interest is too long';
  if (body?.acceptTerms !== true) fields.acceptTerms = 'You need to agree to the terms';

  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'Please check the form', fields);
  }

  return { fullName, email, password, role, mainInterest: mainInterest || undefined };
}

export function parseEmail(body) {
  const email = readEmail(body);
  if (!email) {
    throw new HttpError(400, 'Please check the form', { email: 'Enter a valid email address' });
  }
  return email;
}

export function parseLogin(body) {
  const fields = {};
  const email = readEmail(body);
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!email) fields.email = 'Enter a valid email address';
  if (!password) fields.password = 'Enter your password';
  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'Please check the form', fields);
  }

  return { email, password, rememberMe: body.rememberMe === true };
}

export function parsePasswordReset(body) {
  const fields = {};
  const email = readEmail(body);
  const code = text(body?.code);
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!email) fields.email = 'Enter a valid email address';
  if (!CODE_PATTERN.test(code)) fields.code = 'Enter the 6-digit code';
  const problem = passwordProblem(password);
  if (problem) fields.password = problem;
  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'Please check the form', fields);
  }

  return { email, code, password };
}

export function parseVerification(body) {
  const email = parseEmail(body);
  const code = text(body?.code);
  if (!CODE_PATTERN.test(code)) {
    throw new HttpError(400, 'Please check the form', { code: 'Enter the 6-digit code' });
  }
  return { email, code };
}
