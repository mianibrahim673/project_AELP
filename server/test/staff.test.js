import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { after, before, beforeEach, describe, mock, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Activity from '../src/models/Activity.js';
import Category from '../src/models/Category.js';
import Course from '../src/models/Course.js';
import Staff from '../src/models/Staff.js';
import User from '../src/models/User.js';
import { mailer } from '../src/services/mailer.js';
import { HttpError } from '../src/utils/httpError.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const SCRIPT = fileURLToPath(new URL('../scripts/create-super-admin.js', import.meta.url));
const PASSWORD = 'learning123';
const NEW_PASSWORD = 'teaching456';
const UNKNOWN_ID = 'a'.repeat(24);
const LINK = /\/staff\/set-password#([a-f\d]{64})/;

let database;
let app;
let passwordHash;
let sent;
let boss;
let count = 0;

const cookieOf = (staff) =>
  `staff_session=${jwt.sign({ version: staff.sessionVersion }, SECRET, { subject: staff.id, audience: 'staff', expiresIn: 60 })}`;
async function addStaff(role, changes = {}) {
  count += 1;
  const staff = await Staff.create({
    ...{ fullName: `Staff ${count}`, email: `staff${count}@example.com`, role, status: 'active', passwordHash },
    ...changes,
  });
  return { staff, id: staff.id, email: staff.email, cookie: cookieOf(staff) };
}
async function addUser(roles, email) {
  const user = await User.create({
    ...{ fullName: 'Bilal Ahmed', email, passwordHash, roles, termsAcceptedAt: new Date(), emailVerified: true },
  });
  return { user, cookie: `session=${jwt.sign({}, SECRET, { subject: user.id, expiresIn: 60 })}` };
}
const send = (method, url, who, body) => {
  const call = request(app)[method](`/api${url}`);
  if (who) call.set('Cookie', who.cookie);
  return body === undefined ? call : call.send(body);
};
const invite = (changes, who = boss) =>
  send('post', '/admin/staff', who, { fullName: 'Hina Raza', email: 'hina@example.com', role: 'moderator', ...changes });
const setPassword = (token, password = NEW_PASSWORD) => send('post', '/staff/set-password', null, { token, password });
const login = (email, password = PASSWORD) => send('post', '/staff/login', null, { email, password });
const confirm = (email, code, password = PASSWORD) =>
  send('post', '/staff/login/code', null, { email, password, code });
const changeRole = (id, role, who = boss) => send('put', `/admin/staff/${id}/role`, who, { role });
const turn = (id, isOn, who = boss) => send('put', `/admin/staff/${id}/status`, who, { isOn });
const me = (who) => send('get', '/staff/me', who);
const lastToken = () => LINK.exec(sent.at(-1).address)[1];
const lastCode = () => sent.at(-1).code;
const wrongCode = (code) => (code === '000000' ? '111111' : '000000');
const statuses = (answers) => answers.map(({ status }) => status);
const letAMinutePass = (email, field) =>
  Staff.updateOne({ email }, { [`${field}.sentAt`]: new Date(Date.now() - 61_000) });

before(async () => {
  process.env.JWT_SECRET = SECRET;
  process.env.WEB_URL = 'http://localhost:5173';
  database = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(database.getUri('staff-test'));
  await Promise.all([User, Staff, Activity, Category, Course].map((model) => model.init()));
  app = createApp({ authLimit: 1000 });
  passwordHash = await bcrypt.hash(PASSWORD, 4);
  mock.method(mailer, 'assertReady', () => {});
  mock.method(mailer, 'sendStaffLoginCode', async (email, code) => sent.push({ email, code }));
  mock.method(mailer, 'sendStaffLink', async (email, { address, isReset }) => sent.push({ email, address, isReset }));
  mock.method(mailer, 'sendVerificationCode', async () => {});
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

beforeEach(async () => {
  sent = [];
  await Promise.all([User, Staff, Activity, Category, Course].map((model) => model.deleteMany({})));
  boss = await addStaff('superadmin', { fullName: 'Sara Malik' });
});

describe('what each role can open', () => {
  const AREAS = ['reviews', 'categories', 'refunds', 'staff', 'activity'];
  const allowed = async (who) => {
    const answers = await Promise.all(AREAS.map((area) => send('get', `/admin/${area}`, who)));
    for (const { status } of answers) assert.ok([200, 403].includes(status), String(status));
    return AREAS.filter((area, index) => answers[index].status === 200);
  };

  test('is checked by the server', async () => {
    const roles = { superadmin: AREAS, moderator: ['reviews', 'categories'], finance: ['refunds'] };
    for (const [role, areas] of Object.entries(roles)) {
      const who = await addStaff(role);
      assert.deepEqual(await allowed(who), areas);
      assert.deepEqual((await me(who)).body.staff.areas.toSorted(), areas.toSorted());
    }
  });

  test('is nothing for users, also with the old admin role', async () => {
    const old = await addUser(['student', 'admin'], 'old@example.com');
    for (const area of AREAS) await send('get', `/admin/${area}`, old).expect(401);
    assert.deepEqual((await send('get', '/auth/me', old).expect(200)).body.user.roles, ['student']);
    // The token of a user in the cookie of staff, and the other way round.
    await me({ cookie: old.cookie.replace('session', 'staff_session') }).expect(401);
    await send('get', '/auth/me', { cookie: boss.cookie.replace('staff_session', 'session') }).expect(401);
    await send('get', '/student/wallet', boss).expect(401);
  });

  test('keeps every change of staff for the Super admin', async () => {
    const { id } = await addStaff('finance');
    for (const role of ['moderator', 'finance']) {
      const who = await addStaff(role);
      const answers = await Promise.all([
        ...[invite({}, who), changeRole(id, 'superadmin', who), turn(id, false, who)],
        ...[send('post', `/admin/staff/${id}/invitation`, who), send('delete', `/admin/staff/${id}/invitation`, who)],
      ]);
      assert.deepEqual(statuses(answers), [403, 403, 403, 403, 403]);
    }
    assert.equal(await Activity.countDocuments(), 0);
  });
});

describe('an invitation', () => {
  test('lets the person choose a password once and then log in', async () => {
    const { body } = await invite({ fullName: ' Hina  Raza ', email: ' Hina@Example.com ' }).expect(201);
    assert.deepEqual([body.staff.status, body.staff.fullName, body.emailed], ['invited', 'Hina Raza', true]);
    assert.equal(sent[0].email, 'hina@example.com');
    const token = lastToken();
    // The answer and the database do not have the secret.
    assert.ok(!JSON.stringify(body).includes(token));
    assert.ok(!JSON.stringify(await Staff.find().lean()).includes(token));

    const opened = (await send('post', '/staff/link', null, { token }).expect(200)).body;
    assert.deepEqual(opened, {
      staff: { fullName: 'Hina Raza', email: 'hina@example.com', role: 'moderator' },
      isNew: true,
    });
    // A weak password does not use the link up.
    assert.ok((await setPassword(token, 'short')).body.fields.password);
    assert.deepEqual(statuses(await Promise.all([setPassword(token), setPassword(token)])).sort(), [204, 410]);
    await setPassword(token).expect(410);
    await send('post', '/staff/link', null, { token }).expect(410);

    await login('hina@example.com', NEW_PASSWORD).expect(200);
    const answer = await confirm('hina@example.com', lastCode(), NEW_PASSWORD).expect(200);
    assert.equal(answer.body.staff.role, 'moderator');
    assert.equal(await User.countDocuments(), 0);
  });

  test('expires', async () => {
    await invite().expect(201);
    const { link } = await Staff.findOne({ email: 'hina@example.com' });
    assert.ok(Math.abs(link.expiresAt - Date.now() - 48 * 60 * 60 * 1000) < 10_000);
    await Staff.updateOne({ email: 'hina@example.com' }, { 'link.expiresAt': new Date(Date.now() - 1) });
    await setPassword(lastToken()).expect(410);
    await login('hina@example.com', NEW_PASSWORD).expect(401);
  });

  test('can be sent again, and then only the new link works', async () => {
    const { id } = (await invite()).body.staff;
    const first = lastToken();
    await send('post', `/admin/staff/${id}/invitation`, boss).expect(200);
    await setPassword(first).expect(410);
    await setPassword(lastToken()).expect(204);
    // Not an invitation any more.
    await send('post', `/admin/staff/${id}/invitation`, boss).expect(404);
    await send('delete', `/admin/staff/${id}/invitation`, boss).expect(404);
  });

  test('can be cancelled', async () => {
    const { id } = (await invite()).body.staff;
    await send('delete', `/admin/staff/${id}/invitation`, boss).expect(200);
    await setPassword(lastToken()).expect(410);
    await invite().expect(201);
  });

  test('is refused for an email with an account', async () => {
    await addUser(['student'], 'user@example.com');
    for (const email of ['user@example.com', boss.email]) {
      const response = await invite({ email });
      assert.equal(response.status, 409);
      assert.ok(response.body.fields.email);
    }
    const atOnce = await Promise.all([invite(), invite()]);
    assert.deepEqual(statuses(atOnce).sort(), [201, 409]);
  });

  test('needs a name, an email and a known role', async () => {
    for (const role of ['admin', 'administrator', '', ['superadmin']]) {
      assert.ok((await invite({ role }).expect(400)).body.fields.role);
    }
    const { fields } = (await invite({ fullName: '', email: 'x' }).expect(400)).body;
    assert.deepEqual(Object.keys(fields).sort(), ['email', 'fullName']);
    for (const token of ['', 'x', 'a'.repeat(63), { $ne: null }]) await setPassword(token).expect(400);
    await setPassword('a'.repeat(64)).expect(410);
  });

  test('stays when the email fails, so it can be sent again', async () => {
    mailer.sendStaffLink.mock.mockImplementationOnce(async () => {
      throw new HttpError(503, 'No email');
    });
    const { body } = await invite().expect(201);
    assert.deepEqual([body.emailed, body.staff.status], [false, 'invited']);
  });

  test('blocks the email for a user account', async () => {
    await invite().expect(201);
    const response = await send('post', '/auth/register', null, {
      ...{ fullName: 'Hina Raza', email: 'hina@example.com', password: PASSWORD, role: 'student', acceptTerms: true },
    });
    assert.equal(response.status, 409);
    assert.equal(await User.countDocuments(), 0);
  });
});

describe('the staff login', () => {
  test('needs the password and then the code', async () => {
    const answer = await login(boss.email).expect(200);
    assert.deepEqual(answer.body, { codeSent: true });
    assert.equal(answer.headers['set-cookie'], undefined);
    const code = lastCode();
    await confirm(boss.email, wrongCode(code)).expect(400);
    await confirm(boss.email, code, 'wrong-password1').expect(401);
    // The code works once, also when it is sent twice together.
    const both = await Promise.all([confirm(boss.email, code), confirm(boss.email, code)]);
    assert.deepEqual(statuses(both).sort(), [200, 400]);

    const [cookie] = both.find(({ status }) => status === 200).headers['set-cookie'];
    assert.match(cookie, /^staff_session=.*HttpOnly; SameSite=Strict/);
    assert.doesNotMatch(cookie, /Max-Age|Expires/);
    assert.equal((await me({ cookie: cookie.split(';')[0] }).expect(200)).body.staff.email, boss.email);
    assert.ok((await Staff.findById(boss.id)).lastLoginAt);
  });

  test('gives the same answer for every wrong login', async () => {
    await addUser(['student'], 'user@example.com');
    const off = await addStaff('finance', { status: 'off' });
    const answers = await Promise.all([
      ...[login('nobody@example.com'), login('user@example.com'), login(off.email), login(boss.email, 'wrong-pass1')],
    ]);
    assert.deepEqual(statuses(answers), [401, 401, 401, 401]);
    assert.equal(new Set(answers.map(({ body }) => body.message)).size, 1);
    assert.equal(sent.length, 0);
    // The normal login does not know staff, and answers as for an unknown email.
    const normal = (email) => send('post', '/auth/login', null, { email, password: PASSWORD });
    const [staff, unknown] = [await normal(boss.email), await normal('nobody@example.com')];
    assert.deepEqual([staff.status, staff.body], [401, unknown.body]);
  });

  test('locks the account after five wrong passwords, also in parallel', async () => {
    const wrong = await Promise.all(Array.from({ length: 8 }, () => login(boss.email, 'wrong-pass1')));
    assert.ok(wrong.every(({ status }) => status === 401));
    assert.equal((await Staff.findById(boss.id)).failedLogins, 5);
    await login(boss.email).expect(401);
    // The time is over.
    await Staff.updateOne({ _id: boss.id }, { failedUntil: new Date(Date.now() - 1) });
    await login(boss.email).expect(200);
    assert.equal((await Staff.findById(boss.id)).failedLogins, 0);
  });

  test('allows five tries for a code, and one code a minute', async () => {
    await login(boss.email).expect(200);
    const code = lastCode();
    await login(boss.email).expect(200);
    assert.equal(sent.length, 1);
    for (let n = 0; n < 5; n += 1) await confirm(boss.email, wrongCode(code)).expect(400);
    await confirm(boss.email, code).expect(400);
    await letAMinutePass(boss.email, 'loginCode');
    await login(boss.email).expect(200);
    assert.equal(sent.length, 2);
    await Staff.updateOne({ _id: boss.id }, { 'loginCode.expiresAt': new Date(Date.now() - 1) });
    await confirm(boss.email, lastCode()).expect(400);
  });

  test('is limited for each address', async () => {
    const strict = createApp({ authLimit: 2 });
    const attempt = () => request(strict).post('/api/staff/login').send({ email: 'a@example.com', password: PASSWORD });
    assert.deepEqual(statuses([await attempt(), await attempt(), await attempt()]), [401, 401, 429]);
  });

  test('can get a new password with a link, which ends the sessions', async () => {
    const forgot = (email) => send('post', '/staff/forgot-password', null, { email }).expect(200);
    const known = await forgot(boss.email);
    const unknown = await forgot('nobody@example.com');
    assert.deepEqual(known.body, unknown.body);
    await forgot(boss.email);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].isReset, true);
    await me(boss).expect(200);
    await setPassword(lastToken()).expect(204);
    await me(boss).expect(401);
    await login(boss.email).expect(401);
    await login(boss.email, NEW_PASSWORD).expect(200);
  });
});

describe('changing staff', () => {
  test('ends the sessions of that person at once', async () => {
    const person = await addStaff('moderator');
    await me(person).expect(200);
    await changeRole(person.id, 'finance').expect(200);
    await me(person).expect(401);
    const fresh = { cookie: cookieOf(await Staff.findById(person.id)) };
    assert.equal((await me(fresh)).body.staff.role, 'finance');

    await turn(person.id, false).expect(200);
    await me(fresh).expect(401);
    await login(person.email).expect(401);
    await turn(person.id, true).expect(200);
    // The old session does not come back.
    await me(fresh).expect(401);
    await login(person.email).expect(200);
  });

  test('stops a code and a link that were sent before', async () => {
    const person = await addStaff('moderator');
    await login(person.email).expect(200);
    const code = lastCode();
    await send('post', '/staff/forgot-password', null, { email: person.email }).expect(200);
    const token = lastToken();
    await turn(person.id, false).expect(200);
    await turn(person.id, true).expect(200);
    await confirm(person.email, code).expect(400);
    await setPassword(token).expect(410);
  });

  test('is refused for yourself, the unknown and what is already so', async () => {
    const person = await addStaff('moderator');
    const invited = (await invite()).body.staff.id;
    await changeRole(boss.id, 'finance').expect(409);
    await turn(boss.id, false).expect(409);
    for (const id of ['x', UNKNOWN_ID, invited]) {
      await changeRole(id, 'finance').expect(404);
      await turn(id, false).expect(404);
    }
    await turn(person.id, true).expect(404);
    await turn(person.id, 'no').expect(400);
    await changeRole(person.id, 'admin').expect(400);
  });

  test('always leaves one active Super admin, also when two act at the same moment', async () => {
    for (let round = 0; round < 6; round += 1) {
      const other = await addStaff('superadmin');
      const again = { ...boss, cookie: cookieOf(await Staff.findById(boss.id)) };
      const answers = await Promise.all(
        round % 2
          ? [turn(other.id, false, again), turn(boss.id, false, other)]
          : [changeRole(other.id, 'finance', again), changeRole(boss.id, 'moderator', other)],
      );
      assert.equal(answers.filter(({ status }) => status === 200).length, 1, statuses(answers).join());
      const left = await Staff.find({ role: 'superadmin', status: 'active' });
      assert.equal(left.length, 1);
      boss = { id: left[0].id, email: left[0].email, cookie: cookieOf(left[0]) };
    }
  });
});

describe('the activity log', () => {
  const entries = async () => (await send('get', '/admin/activity', boss).expect(200)).body.entries;
  const lines = async () => (await entries()).map(({ staffName, action, target, details }) => [staffName, action, target, details]);

  test('has every change of staff and categories, the newest first', async () => {
    const { id } = (await invite()).body.staff;
    await setPassword(lastToken()).expect(204);
    await changeRole(id, 'finance').expect(200);
    await turn(id, false).expect(200);
    const form = { name: 'Design', description: '', parent: '', visible: true };
    const { category } = (await send('post', '/admin/categories', boss, form).expect(201)).body;
    await send('put', `/admin/categories/${category.id}`, boss, { ...form, name: 'Art', visible: false }).expect(200);
    await send('delete', `/admin/categories/${category.id}`, boss).expect(200);
    // Something that fails leaves no line.
    await send('delete', `/admin/categories/${category.id}`, boss).expect(404);
    const email = 'hina@example.com';
    assert.deepEqual(await lines(), [
      ['Sara Malik', 'Deleted a category', 'Art', ''],
      ['Sara Malik', 'Changed a category', 'Art', 'Was Design. Now hidden'],
      ['Sara Malik', 'Added a category', 'Design', ''],
      ['Sara Malik', 'Turned a staff account off', email, ''],
      ['Sara Malik', 'Changed a staff role', email, 'Moderator to Finance officer'],
      ['Hina Raza', 'Accepted the invitation', email, ''],
      ['Sara Malik', 'Invited a staff member', email, 'Moderator'],
    ]);
  });

  test('has the decision about a course, and nobody decides about their own', async () => {
    const teacher = await addUser(['instructor'], 'teacher@example.com');
    const course = await Course.create({
      ...{ instructor: teacher.user._id, title: 'React', category: new mongoose.Types.ObjectId(), level: 'Beginner' },
      ...{ price: 0, status: 'review', submittedAt: new Date() },
    });
    const { version } = (await send('get', `/admin/reviews/${course.id}`, boss).expect(200)).body.review;
    const refuse = () =>
      send('post', `/admin/reviews/${course.id}/refuse`, boss, { version, reason: 'Please explain more.' });
    // The website never allows the same email twice, so the test writes it itself.
    await Staff.updateOne({ _id: boss.id }, { email: 'teacher@example.com' });
    await refuse().expect(403);
    await send('post', `/admin/reviews/${course.id}/approve`, boss, { version }).expect(403);
    await Staff.updateOne({ _id: boss.id }, { email: boss.email });
    assert.deepEqual(await lines(), []);
    const both = await Promise.all([refuse(), refuse()]);
    assert.equal(both.filter(({ status }) => status === 200).length, 1);
    assert.deepEqual(await lines(), [['Sara Malik', 'Sent back a course', 'React', 'By Bilal Ahmed']]);
  });

  test('comes in pages and has no way to change it', async () => {
    await Activity.insertMany(
      Array.from({ length: 31 }, (_, n) => ({ staffName: 'A', action: 'B', target: String(n) })),
    );
    const page = async (number) => (await send('get', `/admin/activity?page=${number}`, boss)).body;
    const [first, second] = [await page(1), await page(2)];
    assert.deepEqual([first.entries.length, second.entries.length, first.pages], [30, 1, 2]);
    const { id } = first.entries[0];
    for (const method of ['put', 'patch', 'delete', 'post']) {
      for (const url of ['/admin/activity', `/admin/activity/${id}`]) await send(method, url, boss, {}).expect(404);
    }
  });
});

describe('the command for the first Super admin', () => {
  // Runs outside the server folder, so it cannot read the .env file there.
  const run = (...args) =>
    new Promise((resolve) => {
      const env = { ...process.env, MONGO_URI: database.getUri('staff-test') };
      execFile(process.execPath, [SCRIPT, ...args], { cwd: tmpdir(), env }, (error, stdout, stderr) =>
        resolve({ code: error?.code ?? 0, output: stdout + stderr }),
      );
    });

  test('gives a link to choose a password, and refuses when there is one already', async () => {
    await Staff.deleteMany({});
    const first = await run('First@Example.com', 'Ayesha', 'Khan');
    assert.equal(first.code, 0, first.output);
    // A second try before the first login replaces the first one.
    const { output } = await run('second@example.com', 'Ayesha', 'Khan');
    await setPassword(LINK.exec(first.output)[1]).expect(410);
    await setPassword(LINK.exec(output)[1]).expect(204);
    await login('second@example.com', NEW_PASSWORD).expect(200);
    await confirm('second@example.com', lastCode(), NEW_PASSWORD).expect(200);
    const staff = await Staff.find();
    assert.deepEqual(staff.map(({ email, role, fullName }) => [email, role, fullName]), [
      ['second@example.com', 'superadmin', 'Ayesha Khan'],
    ]);

    const third = await run('third@example.com', 'Omar', 'Ali');
    assert.deepEqual([third.code, await Staff.countDocuments()], [1, 1]);
    assert.match(third.output, /There is a Super admin already/);
  });

  test('refuses the email of a user, a missing name and a live site without its address', async () => {
    await Staff.deleteMany({});
    await addUser(['student', 'admin'], 'user@example.com');
    const answers = await Promise.all([
      run('user@example.com', 'Bilal', 'Ahmed'),
      run('new@example.com'),
      run('new@example.com', 'Bilal', 'Ahmed', '--live'),
      run('new@example.com', 'Bilal', 'Ahmed', '--live=http://example.com'),
    ]);
    assert.deepEqual(answers.map(({ code }) => code), [1, 1, 1, 1]);
    for (const [index, text] of [/user account/, /full name/, /address of the live site/, /address of the live site/].entries()) {
      assert.match(answers[index].output, text);
    }
    assert.equal(await Staff.countDocuments(), 0);
  });
});
