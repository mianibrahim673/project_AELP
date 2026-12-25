// Gives the admin role to an account that exists already and has verified its email.
// Run it in the server folder: npm.cmd run make-admin -- email@example.com
// This is the only way to become an admin. No API can do it.
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/config/db.js';
import User from '../src/models/User.js';

async function makeAdmin(email) {
  if (!email) throw new Error('Write the email of the account: npm.cmd run make-admin -- email@example.com');

  await connectDatabase();
  const before = await User.findOneAndUpdate(
    { email, emailVerified: true },
    { $addToSet: { roles: 'admin' } },
    { returnDocument: 'before' },
  );
  if (before) return before.roles.includes('admin') ? `${email} is already an admin` : `${email} is now an admin`;

  throw new Error(
    (await User.exists({ email }))
      ? `${email} has not verified its email yet. Verify it first, then run this again.`
      : `There is no account with the email ${email}. Sign up on the website first.`,
  );
}

try {
  console.log(await makeAdmin(process.argv[2]?.trim().toLowerCase()));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
