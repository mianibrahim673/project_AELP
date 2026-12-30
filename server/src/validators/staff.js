import { STAFF_ROLES } from '../config/staff.js';
import { HttpError } from '../utils/httpError.js';
import { nameProblem, text } from '../utils/text.js';
import { passwordProblem, readEmail } from './auth.js';
import { refuseProblems } from './fields.js';

const MAX_PAGE = 1000;
const roleProblem = (role) => (STAFF_ROLES.includes(role) ? null : 'Choose a role');

export function parseInvitation(body) {
  const fullName = text(body?.fullName).replace(/\s+/g, ' ');
  const email = readEmail(body);
  const role = text(body?.role);
  refuseProblems({
    fullName: nameProblem(fullName),
    email: email ? null : 'Enter a valid email address',
    role: roleProblem(role),
  });
  return { fullName, email, role };
}

export function parseStaffRole(body) {
  const role = text(body?.role);
  refuseProblems({ role: roleProblem(role) });
  return role;
}

export function parseSwitch(body) {
  if (typeof body?.isOn !== 'boolean') throw new HttpError(400, 'Choose on or off');
  return body.isOn;
}

// The secret part of a one-time link.
export function parseToken(body) {
  const token = text(body?.token);
  if (!/^[a-f\d]{64}$/.test(token)) throw new HttpError(400, 'This link is not complete. Copy all of it from the email.');
  return token;
}

export function parseNewPassword(body) {
  const password = typeof body?.password === 'string' ? body.password : '';
  refuseProblems({ password: passwordProblem(password) });
  return password;
}

export function parsePage(query) {
  const page = Number(text(query.page));
  return Number.isInteger(page) && page >= 1 && page <= MAX_PAGE ? page : 1;
}
