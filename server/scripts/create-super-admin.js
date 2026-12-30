// Creates the first Super admin, for an email that has no account on the website. Run it in the server folder:
//   npm.cmd run create-super-admin -- email@example.com Full Name
// For the live site add its address. Then it asks for the connection string and does not show or save it:
//   npm.cmd run create-super-admin -- email@example.com Full Name --live=https://example.com
// It prints a one-time link to set the password. Every other staff account is invited on the website.
import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/config/db.js';
import Activity from '../src/models/Activity.js';
import Staff from '../src/models/Staff.js';
import User from '../src/models/User.js';
import { createLink } from '../src/services/staff.js';
import { parseInvitation } from '../src/validators/staff.js';

const LIVE = '--live=';

async function askHidden(question) {
  process.stdout.write(question);
  const hidden = new Writable({ write: (chunk, encoding, done) => done() });
  const input = createInterface({ input: process.stdin, output: hidden, terminal: process.stdin.isTTY });
  const answer = await input.question('');
  input.close();
  process.stdout.write('\n');
  return answer.trim();
}

function readWords(words) {
  const [email, ...name] = words.filter((word) => !word.startsWith('--'));
  const live = words.find((word) => word.startsWith('--live'));
  const website = live?.startsWith(LIVE) ? live.slice(LIVE.length) : null;
  if (live && !(URL.canParse(website ?? '') && new URL(website).protocol === 'https:')) {
    throw new Error('Write the address of the live site too: --live=https://example.com');
  }
  try {
    return { ...parseInvitation({ email, fullName: name.join(' '), role: 'superadmin' }), website };
  } catch {
    throw new Error('Write the email and the full name: npm.cmd run create-super-admin -- email@example.com Full Name');
  }
}

async function createSuperAdmin({ website, ...details }) {
  if (website) process.env.MONGO_URI = await askHidden('Paste the connection string of the live site (it stays hidden), then press Enter: ');
  await connectDatabase();
  console.log(`Database name: ${mongoose.connection.name}`);
  await Promise.all([Staff.init(), Activity.init()]);

  if (await User.exists({ email: details.email })) {
    throw new Error(
      `${details.email} belongs to a user account. Staff need another email. With Gmail you can write +staff before the @: the emails arrive in the same inbox.`,
    );
  }
  const { address, link } = createLink({ website: website ?? process.env.WEB_URL ?? 'http://localhost:5173' });
  await mongoose.connection.transaction(async (session) => {
    if (await Staff.exists({ role: 'superadmin', status: 'active', lastLoginAt: { $ne: null } }).session(session)) {
      throw new Error('There is a Super admin already. Log in and invite other staff on the Staff page.');
    }
    // Nobody has ever logged in as Super admin, so an earlier try with an old link or a wrong email goes away.
    await Staff.deleteMany({ role: 'superadmin' }, { session });
    if (await Staff.exists({ email: details.email }).session(session)) {
      throw new Error(`${details.email} belongs to another staff member.`);
    }
    await Staff.create([{ ...details, link }], { session });
    await Activity.create(
      [{ staffName: 'Setup command', action: 'Created the first Super admin', target: details.email }],
      { session },
    );
  });
  return `Open this link in your browser and choose a password. It works once, for 48 hours. Do not share it.\n\n${address}\n`;
}

try {
  console.log(await createSuperAdmin(readWords(process.argv.slice(2))));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
