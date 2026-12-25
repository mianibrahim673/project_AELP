import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { mailer, sendInBackground } from '../services/mailer.js';
import { endSession } from '../services/session.js';
import { createVerification, MAX_ATTEMPTS, RESEND_WAIT_MS } from '../services/verificationCode.js';
import { HttpError } from '../utils/httpError.js';
import { parseEmail, parsePasswordReset } from '../validators/auth.js';

// Compared when there is no code to check, so that answer takes as long as a wrong code.
const unusedHash = bcrypt.hash(randomUUID(), 10);

export async function requestPasswordReset(req, res) {
  const email = parseEmail(req.body);
  mailer.assertReady();

  const { code, verification } = await createVerification();
  // Nothing is sent to unknown emails, or within a minute of the last code.
  const user = await User.findOneAndUpdate(
    {
      email,
      $or: [
        { passwordReset: { $exists: false } },
        { 'passwordReset.sentAt': { $lte: new Date(Date.now() - RESEND_WAIT_MS) } },
      ],
    },
    { $set: { passwordReset: verification } },
    { returnDocument: 'before' },
  ).select('+passwordReset');
  if (user) {
    // If this email fails, the user does not have to wait a minute for the next try.
    const old = user.passwordReset;
    sendInBackground(mailer.sendPasswordResetCode(user.email, code), () =>
      User.updateOne(
        { _id: user._id, 'passwordReset.codeHash': verification.codeHash },
        old ? { $set: { passwordReset: old } } : { $unset: { passwordReset: 1 } },
      ),
    );
  }

  // The same answer for every case, so nobody can test which emails have an account.
  res.json({ message: 'If this email has an account, a code is on its way.' });
}

export async function resetPassword(req, res) {
  // A weak password is refused here, before the code is tried.
  const { email, code, password } = parsePasswordReset(req.body);
  const refused = new HttpError(400, 'This code is wrong or has expired. You can ask for a new one.');

  // Counting the try and reading the code in one step means parallel guesses are all counted.
  const user = await User.findOneAndUpdate(
    {
      email,
      'passwordReset.expiresAt': { $gt: new Date() },
      'passwordReset.attempts': { $lt: MAX_ATTEMPTS },
    },
    { $inc: { 'passwordReset.attempts': 1 } },
  ).select('+passwordReset +passwordHash');

  const codeHash = user?.passwordReset.codeHash;
  const matches = await bcrypt.compare(code, codeHash ?? (await unusedHash));
  if (!user || !matches) throw refused;

  // Told only to someone with the right code. The try is given back, so the code stays usable.
  if (await bcrypt.compare(password, user.passwordHash)) {
    await User.updateOne(
      { _id: user._id, 'passwordReset.codeHash': codeHash },
      { $inc: { 'passwordReset.attempts': -1 } },
    );
    throw new HttpError(400, 'Please check the form', {
      password: 'This is your current password. Choose a different one.',
    });
  }

  const changed = await User.findOneAndUpdate(
    // The code must still be there, so it works only once even when sent twice together.
    { _id: user._id, 'passwordReset.codeHash': codeHash },
    {
      // The code came by email, so it also proves that the email belongs to this person.
      $set: { passwordHash: await bcrypt.hash(password, 12), emailVerified: true },
      $unset: { passwordReset: 1, verification: 1 },
      $inc: { sessionVersion: 1 },
    },
  );
  if (!changed) throw refused;

  endSession(res);
  res.status(204).end();
}
