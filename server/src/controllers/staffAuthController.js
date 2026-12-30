import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { STAFF_AREAS } from '../config/staff.js';
import Staff from '../models/Staff.js';
import { mailer, sendInBackground } from '../services/mailer.js';
import { createLink, findByLink, setPassword } from '../services/staff.js';
import { endStaffSession, startStaffSession } from '../services/staffSession.js';
import { createVerification, MAX_ATTEMPTS, RESEND_WAIT_MS } from '../services/verificationCode.js';
import { HttpError } from '../utils/httpError.js';
import { parseEmail, parseLogin, parseVerification } from '../validators/auth.js';
import { parseNewPassword, parseToken } from '../validators/staff.js';

const MAX_WRONG = 5;
const LOCK_MS = 15 * 60 * 1000;

// Compared when there is no account, so that answer takes as long as a wrong password.
const unusedHash = bcrypt.hash(randomUUID(), 12);

const staffView = ({ id, fullName, email, role }) => ({ id, fullName, email, role, areas: STAFF_AREAS[role] });

// Returns the staff member when the password is right. The answer is the same for an unknown email, a
// wrong password, a locked account and one that is turned off.
async function checkPassword({ email, password }) {
  const now = new Date();
  // Counts the try before the password is compared, so parallel guesses are all counted. After 5 wrong
  // ones nothing is compared for 15 minutes, and then the count starts again.
  const staff = await Staff.findOneAndUpdate(
    { email, status: 'active', $or: [{ failedLogins: { $lt: MAX_WRONG } }, { failedUntil: { $lte: now } }] },
    [
      {
        $set: {
          failedLogins: { $cond: [{ $gte: ['$failedLogins', MAX_WRONG] }, 1, { $add: ['$failedLogins', 1] }] },
          failedUntil: new Date(now.getTime() + LOCK_MS),
        },
      },
    ],
    { updatePipeline: true },
  ).select('+passwordHash +loginCode');
  const matches = await bcrypt.compare(password, staff?.passwordHash ?? (await unusedHash));
  if (!staff || !matches) {
    throw new HttpError(401, `Email or password is wrong. After ${MAX_WRONG} wrong tries an account is locked for 15 minutes.`);
  }
  await Staff.updateOne({ _id: staff._id }, { failedLogins: 0 });
  return staff;
}

// Step 1: the password. The code goes out by email, at most one a minute.
export async function loginStaff(req, res) {
  const details = parseLogin(req.body);
  mailer.assertReady();
  const staff = await checkPassword(details);

  const { code, verification } = await createVerification();
  const { matchedCount } = await Staff.updateOne(
    {
      _id: staff._id,
      $or: [
        { loginCode: { $exists: false } },
        { 'loginCode.sentAt': { $lte: new Date(Date.now() - RESEND_WAIT_MS) } },
      ],
    },
    { $set: { loginCode: verification } },
  );
  if (matchedCount === 1) {
    try {
      await mailer.sendStaffLoginCode(staff.email, code);
    } catch (error) {
      await Staff.updateOne({ _id: staff._id, 'loginCode.codeHash': verification.codeHash }, { $unset: { loginCode: 1 } });
      throw error;
    }
  }
  res.json({ codeSent: true });
}

// Step 2: the password again and the code. Asking for both means that a code alone is of no use.
export async function confirmStaffLogin(req, res) {
  const details = parseLogin(req.body);
  const { code } = parseVerification(req.body);
  const { _id } = await checkPassword(details);
  const refused = new HttpError(400, 'This code is wrong or has expired. Go back to get a new one.');

  // Counting the try and reading the code in one step means parallel guesses are all counted.
  const staff = await Staff.findOneAndUpdate(
    { _id, 'loginCode.expiresAt': { $gt: new Date() }, 'loginCode.attempts': { $lt: MAX_ATTEMPTS } },
    { $inc: { 'loginCode.attempts': 1 } },
  ).select('+loginCode');
  if (!staff || !(await bcrypt.compare(code, staff.loginCode.codeHash))) throw refused;

  // The code must still be there, so it works only once even when sent twice together.
  const loggedIn = await Staff.findOneAndUpdate(
    { _id, status: 'active', 'loginCode.codeHash': staff.loginCode.codeHash },
    { $set: { lastLoginAt: new Date() }, $unset: { loginCode: 1 } },
    { returnDocument: 'after' },
  );
  if (!loggedIn) throw refused;

  startStaffSession(res, loggedIn);
  res.json({ staff: staffView(loggedIn) });
}

export function logoutStaff(req, res) {
  endStaffSession(res);
  res.status(204).end();
}

export function currentStaff(req, res) {
  res.json({ staff: staffView(req.staff) });
}

// The same answer for every email, so nobody can test which ones are staff.
export async function requestStaffPassword(req, res) {
  const email = parseEmail(req.body);
  mailer.assertReady();
  const { address, link } = createLink({ isReset: true });
  const staff = await Staff.findOneAndUpdate(
    {
      email,
      status: 'active',
      $or: [{ link: { $exists: false } }, { 'link.sentAt': { $lte: new Date(Date.now() - RESEND_WAIT_MS) } }],
    },
    { $set: { link } },
  );
  if (staff) {
    sendInBackground(mailer.sendStaffLink(staff.email, { address, isReset: true }), () =>
      Staff.updateOne({ _id: staff._id, 'link.tokenHash': link.tokenHash }, { $unset: { link: 1 } }),
    );
  }
  res.json({ message: 'If this is a staff email, a link is on its way. It works for one hour.' });
}

// Whose link it is, so the page can show it before the password is set.
export async function openStaffLink(req, res) {
  const { fullName, email, role, status } = await findByLink(parseToken(req.body));
  res.json({ staff: { fullName, email, role }, isNew: status === 'invited' });
}

export async function setStaffPassword(req, res) {
  // A weak password is refused here, before the link is used.
  const token = parseToken(req.body);
  await setPassword(token, parseNewPassword(req.body));
  endStaffSession(res);
  res.status(204).end();
}
