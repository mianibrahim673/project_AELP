import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { STAFF_ROLE_NAMES } from '../config/staff.js';
import Staff from '../models/Staff.js';
import User from '../models/User.js';
import { HttpError } from '../utils/httpError.js';
import { logged } from './activity.js';

const HOUR = 60 * 60 * 1000;
const INVITATION_MS = 48 * HOUR;
const RESET_MS = HOUR;
const DUPLICATE_KEY = 11000;

const hashOf = (token) => createHash('sha256').update(token).digest('hex');
const notFound = () => new HttpError(404, 'Staff account not found');
const emailTaken = () => new HttpError(409, 'Please check the form', { email: 'This email already has an account' });

// Returns the address to send and the record to store. The token is long and random, so a fast hash is
// enough. It stands after #, so the browser never sends it to a server or another website by itself.
export function createLink({ isReset = false, website = process.env.WEB_URL } = {}) {
  if (!website) throw new HttpError(503, 'WEB_URL is not set on this server, so no link can be made.');
  const token = randomBytes(32).toString('hex');
  const now = Date.now();
  return {
    address: `${website.replace(/\/+$/, '')}/staff/set-password#${token}`,
    link: {
      tokenHash: hashOf(token),
      expiresAt: new Date(now + (isReset ? RESET_MS : INVITATION_MS)),
      sentAt: new Date(now),
    },
  };
}

const byToken = (token) => ({
  'link.tokenHash': hashOf(token),
  'link.expiresAt': { $gt: new Date() },
  status: { $in: ['invited', 'active'] },
});
const linkOver = () =>
  new HttpError(410, 'This link was used already or has expired. Ask a Super admin for a new one.');

export async function findByLink(token) {
  const staff = await Staff.findOne(byToken(token));
  if (!staff) throw linkOver();
  return staff;
}

// Works once: the link is part of the search and goes away in the same step.
export async function setPassword(token, password) {
  const found = await findByLink(token);
  const passwordHash = await bcrypt.hash(password, 12);
  const isNew = found.status === 'invited';
  await logged(found, isNew ? 'Accepted the invitation' : 'Set a new password', async (session) => {
    const changed = await Staff.findOneAndUpdate(
      byToken(token),
      {
        $set: { passwordHash, status: 'active', failedLogins: 0 },
        $unset: { link: 1, loginCode: 1 },
        $inc: { sessionVersion: 1 },
      },
      { session },
    );
    if (!changed) throw linkOver();
    return { target: found.email };
  });
}

// An email belongs to a user or to a staff member, never to both.
export async function inviteStaff(by, { fullName, email, role }, link) {
  if (await User.exists({ email })) throw emailTaken();
  let staff;
  try {
    staff = await logged(by, 'Invited a staff member', async (session) => {
      const [result] = await Staff.create([{ fullName, email, role, link }], { session });
      return { result, target: email, details: STAFF_ROLE_NAMES[role] };
    });
  } catch (error) {
    if (error.code === DUPLICATE_KEY) throw emailTaken();
    throw error;
  }
  // Someone may have signed up at the same moment. authController.js looks in the other direction.
  if (await User.exists({ email })) {
    await cancelInvitation(by, staff._id);
    throw emailTaken();
  }
  return staff;
}

export const renewInvitation = (by, id, link) =>
  logged(by, 'Sent an invitation again', async (session) => {
    const result = await Staff.findOneAndUpdate(
      { _id: id, status: 'invited' },
      { link },
      { session, returnDocument: 'after' },
    );
    if (!result) throw notFound();
    return { result, target: result.email };
  });

export const cancelInvitation = (by, id) =>
  logged(by, 'Cancelled an invitation', async (session) => {
    const staff = await Staff.findOneAndDelete({ _id: id, status: 'invited' }, { session });
    if (!staff) throw notFound();
    return { target: staff.email };
  });

// Changes the role, or turns an account off or on, and ends its sessions. One active Super admin always
// stays. All of them are touched first: when two requests run at the same moment, both touch the same
// accounts, so the database lets one wait and it then sees the result of the other.
async function changeStaff(by, id, from, changes, describe) {
  if (by._id.equals(id)) throw new HttpError(409, 'Another Super admin must change your account');
  return logged(by, describe.action, async (session) => {
    const active = { role: 'superadmin', status: 'active' };
    await Staff.updateMany(active, { $inc: { guard: 1 } }, { session });
    // The one who asks may have lost the right a moment ago.
    if (!(await Staff.exists({ ...active, _id: by._id }).session(session))) {
      throw new HttpError(403, 'Your role does not allow this');
    }
    const before = await Staff.findOneAndUpdate(
      { _id: id, ...from },
      { $set: changes, $unset: { link: 1, loginCode: 1 }, $inc: { sessionVersion: 1 } },
      { session, returnDocument: 'before', runValidators: true },
    );
    if (!before) throw notFound();
    if ((await Staff.countDocuments(active).session(session)) === 0) {
      throw new HttpError(409, 'One active Super admin must stay');
    }
    return { target: before.email, details: describe.details?.(before) };
  });
}

export const changeRole = (by, id, role) =>
  changeStaff(by, id, { status: { $ne: 'invited' }, role: { $ne: role } }, { role }, {
    action: 'Changed a staff role',
    details: (before) => `${STAFF_ROLE_NAMES[before.role]} to ${STAFF_ROLE_NAMES[role]}`,
  });

export const switchStaff = (by, id, isOn) =>
  changeStaff(by, id, { status: isOn ? 'off' : 'active' }, { status: isOn ? 'active' : 'off' }, {
    action: isOn ? 'Turned a staff account on' : 'Turned a staff account off',
  });

// Nobody decides about themselves. Staff and users are separate accounts with different emails, so this
// should never find anything.
export const isAboutSelf = async (staff, ...users) =>
  Boolean(await User.exists({ _id: { $in: users.filter(Boolean) }, email: staff.email }));
