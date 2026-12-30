import bcrypt from 'bcryptjs';
import Staff from '../models/Staff.js';
import User from '../models/User.js';
import { mailer, sendInBackground } from '../services/mailer.js';
import { createVerification, MAX_ATTEMPTS, RESEND_WAIT_MS } from '../services/verificationCode.js';
import { HttpError } from '../utils/httpError.js';
import { publicUser } from '../utils/publicUser.js';
import { parseEmail, parseRegistration, parseVerification } from '../validators/auth.js';

const emailTaken = () =>
  new HttpError(409, 'Please check the form', { email: 'An account with this email already exists' });

export async function register(req, res) {
  const { password, role, ...details } = parseRegistration(req.body);

  // Checked first, so no account is created that could never be verified.
  mailer.assertReady();

  const { email } = details;
  if ((await User.exists({ email })) || (await Staff.exists({ email }))) throw emailTaken();

  const { code, verification } = await createVerification();
  let user;
  try {
    user = await User.create({
      ...details,
      passwordHash: await bcrypt.hash(password, 12),
      roles: [role],
      termsAcceptedAt: new Date(),
      verification,
    });
  } catch (error) {
    // Two sign-ups at the same moment: the unique index stops the second one.
    if (error.code === 11000) throw emailTaken();
    throw error;
  }
  // Someone may have been invited as staff at the same moment. inviteStaff looks in the other direction.
  if (await Staff.exists({ email })) {
    await User.deleteOne({ _id: user._id, emailVerified: false });
    throw emailTaken();
  }

  try {
    await mailer.sendVerificationCode(user.email, code);
  } catch (error) {
    // Without a code the account is of no use, and it would block the next try with this email.
    await User.deleteOne({ _id: user._id, emailVerified: false });
    throw error;
  }
  res.status(201).json({ user: publicUser(user) });
}

export async function verifyEmail(req, res) {
  const { email, code } = parseVerification(req.body);
  // One message for every case, so nobody can test which emails have an account.
  const refused = new HttpError(400, 'This code is wrong or has expired. You can ask for a new one.');

  // Counting the try and reading the code in one step means parallel guesses are all counted.
  const user = await User.findOneAndUpdate(
    {
      email,
      emailVerified: false,
      'verification.expiresAt': { $gt: new Date() },
      'verification.attempts': { $lt: MAX_ATTEMPTS },
    },
    { $inc: { 'verification.attempts': 1 } },
  ).select('+verification');

  if (!user || !(await bcrypt.compare(code, user.verification.codeHash))) throw refused;

  const verified = await User.findOneAndUpdate(
    { _id: user._id, 'verification.codeHash': user.verification.codeHash },
    { $set: { emailVerified: true }, $unset: { verification: 1 } },
    { returnDocument: 'after' },
  );
  if (!verified) throw refused;

  res.json({ user: publicUser(verified) });
}

export async function resendCode(req, res) {
  const email = parseEmail(req.body);
  mailer.assertReady();

  const { code, verification } = await createVerification();
  // Nothing is sent to unknown or verified emails, or within a minute of the last code.
  const user = await User.findOneAndUpdate(
    {
      email,
      emailVerified: false,
      'verification.sentAt': { $lte: new Date(Date.now() - RESEND_WAIT_MS) },
    },
    { $set: { verification } },
    { returnDocument: 'before' },
  ).select('+verification');
  if (user) {
    // If this email fails, the last code works again and the user does not have to wait a minute.
    sendInBackground(mailer.sendVerificationCode(user.email, code), () =>
      User.updateOne(
        { _id: user._id, 'verification.codeHash': verification.codeHash },
        { $set: { verification: user.verification } },
      ),
    );
  }

  res.json({ message: 'If this email is waiting for verification, a new code is on its way.' });
}
