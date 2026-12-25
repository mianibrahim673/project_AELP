// Gives the admin role to an account that exists already and has verified its email.
// Run it in the server folder: npm.cmd run make-admin -- email@example.com
// For the live site add --live: npm.cmd run make-admin -- email@example.com --live
// Then it asks for the connection string and does not show or save it.
// This is the only way to become an admin. No API can do it.
import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/config/db.js';
import User from '../src/models/User.js';

async function askHidden(question) {
  process.stdout.write(question);
  const hidden = new Writable({ write: (chunk, encoding, done) => done() });
  const input = createInterface({ input: process.stdin, output: hidden, terminal: process.stdin.isTTY });
  const answer = await input.question('');
  input.close();
  process.stdout.write('\n');
  return answer.trim();
}

async function makeAdmin(email, isLive) {
  if (!email) throw new Error('Write the email of the account: npm.cmd run make-admin -- email@example.com');

  if (isLive) process.env.MONGO_URI = await askHidden('Paste the connection string of the live site (it stays hidden), then press Enter: ');
  await connectDatabase();
  console.log(`Database name: ${mongoose.connection.name}`);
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
  const words = process.argv.slice(2);
  const email = words.find((word) => !word.startsWith('--'));
  console.log(await makeAdmin(email?.trim().toLowerCase(), words.includes('--live')));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
