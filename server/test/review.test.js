import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Category from '../src/models/Category.js';
import Course from '../src/models/Course.js';
import Activity from '../src/models/Activity.js';
import Staff from '../src/models/Staff.js';
import User from '../src/models/User.js';
import { visibleCourses } from '../src/services/courseVisibility.js';
import { today } from '../src/utils/day.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const DAY = 24 * 60 * 60 * 1000;
const DESCRIPTION = 'Learn the types that make a JavaScript project easier to change.';
const REASON = 'Please explain the second lesson better.';

let database;
let app;
let uploads;
let admin;
let instructor;
let design;
let id;
let count = 0;

async function addUser(roles) {
  count += 1;
  const user = await User.create({
    fullName: 'Bilal Ahmed',
    email: `user${count}@example.com`,
    passwordHash: 'not-used-here',
    roles,
    termsAcceptedAt: new Date(),
    emailVerified: true,
  });
  return { user, cookie: `session=${jwt.sign({}, SECRET, { subject: user.id, expiresIn: 60 })}` };
}
async function addStaff(role, fullName = 'Sara Malik') {
  count += 1;
  const staff = await Staff.create({ fullName, email: `staff${count}@example.com`, role, status: 'active' });
  const token = jwt.sign({ version: 0 }, SECRET, { subject: staff.id, audience: 'staff', expiresIn: 60 });
  return { staff, cookie: `staff_session=${token}` };
}
const send = (method, url, cookie) => {
  const call = request(app)[method](`/api${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const own = (method, url = '', cookie = instructor.cookie) => send(method, `/instructor/courses/${id}${url}`, cookie);
const review = (method, url = `/${id}`, cookie = admin.cookie) => send(method, `/admin/reviews${url}`, cookie);
const list = async () => (await review('get', '')).body.reviews;
const opened = async () => (await review('get')).body.review;
const decide = (action, body, cookie) => review('post', `/${id}/${action}`, cookie).send(body);
const approve = async () => decide('approve', { version: (await opened()).version });
const refuse = async (reason = REASON) => decide('refuse', { version: (await opened()).version, reason });
const information = (changes) => ({
  title: 'TypeScript basics',
  description: DESCRIPTION,
  category: design.id,
  level: 'Beginner',
  outcomes: ['Write types'],
  ...changes,
});
const change = (changes) => own('put').send(information(changes));
const saved = () => Course.findById(id);
const isVisible = async () => Boolean(await Course.exists({ _id: id, ...visibleCourses() }));

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(database.getUri());
  uploads = await mkdtemp(path.join(tmpdir(), 'aelp-uploads-'));
  await mkdir(`${uploads}-private`);
  await writeFile(path.join(`${uploads}-private`, 'a.mp4'), 'video');
  await writeFile(path.join(`${uploads}-private`, 'b.pdf'), 'file');
  process.env.UPLOADS_DIR = uploads;
  app = createApp();
  await Activity.init();
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
  for (const folder of [uploads, `${uploads}-private`]) await rm(folder, { recursive: true, force: true });
});

// Every test starts with a complete draft.
beforeEach(async () => {
  await Promise.all([User, Category, Course, Staff].map((model) => model.deleteMany({})));
  admin = await addStaff('moderator');
  instructor = await addUser(['instructor']);
  design = await Category.create({ name: 'Design', slug: 'design', visible: true });
  const section = new mongoose.Types.ObjectId();
  const course = await Course.create({
    ...information(),
    instructor: instructor.user._id,
    cover: 'cover.jpg',
    price: 3500,
    sections: [{ _id: section, title: 'Start' }],
    lessons: [{ title: 'Why types?', section, file: 'a.mp4', name: 'why.mp4', size: 5, duration: 480 }],
    resources: [{ title: 'Sheet', name: 'sheet.pdf', file: 'b.pdf', type: 'pdf', size: 4 }],
  });
  id = course.id;
});

describe('the review of a course', () => {
  test('publishes it after an admin approves it', async () => {
    assert.deepEqual(await list(), []);
    assert.equal(await isVisible(), false);
    await own('post', '/submit').expect(200);
    const [{ sentAt, ...waiting }] = await list();
    assert.ok(Date.now() - Date.parse(sentAt) < 10_000);
    assert.deepEqual(waiting, { id, title: 'TypeScript basics', instructor: 'Bilal Ahmed', kind: 'course' });

    assert.equal((await approve()).status, 200);
    assert.equal((await saved()).status, 'published');
    assert.equal(await isVisible(), true);
    assert.deepEqual(await list(), []);
    assert.equal((await review('get')).status, 404);
  });

  test('shows the admin everything, and never the names in storage', async () => {
    await own('post', '/submit');
    const course = await opened();
    assert.deepEqual([course.description, course.level, course.price], [DESCRIPTION, 'Beginner', 3500]);
    assert.doesNotMatch(JSON.stringify(course), /a\.mp4|b\.pdf/);
    const video = await review('get', `/${id}/lessons/${course.lessons[0].id}/video`);
    assert.deepEqual([video.status, video.headers['content-type']], [200, 'video/mp4']);
    const file = await review('get', `/${id}/resources/${course.resources[0].id}/file`);
    assert.match(file.headers['content-disposition'], /attachment.*sheet\.pdf/);
    for (const url of ['lessons/x/video', `lessons/${id}/video`, 'resources/x/file']) {
      assert.equal((await review('get', `/${id}/${url}`)).status, 404);
    }
  });

  test('can send it back with a reason, until it is submitted again', async () => {
    await own('post', '/submit');
    assert.equal((await refuse('short')).status, 400);
    assert.equal((await refuse()).status, 200);
    const { course } = (await own('get')).body;
    assert.deepEqual([course.status, course.refusal], ['draft', REASON]);
    await own('post', '/submit').expect(200);
    assert.equal((await saved()).refusal, null);
  });

  test('decides only about the version that the admin has read', async () => {
    await own('post', '/submit');
    const { version } = await opened();
    await own('post', '/withdraw');
    assert.equal((await decide('approve', { version })).status, 404);
    await change({ title: 'Something else' });
    await own('post', '/submit');
    for (const body of [{ version }, {}, { version: { $ne: null } }]) {
      assert.equal((await decide('approve', body)).status, 409);
      assert.equal((await decide('refuse', { ...body, reason: REASON })).status, 409);
    }
    assert.equal((await saved()).status, 'review');
  });

  test('takes one decision when two arrive at once', async () => {
    await own('post', '/submit');
    const { version } = await opened();
    const answers = await Promise.all([
      decide('approve', { version }),
      decide('refuse', { version, reason: REASON }),
      decide('approve', { version }),
    ]);
    assert.equal(answers.filter(({ status }) => status === 200).length, 1);
  });

  test('works for a course that was submitted before this story', async () => {
    await Course.collection.updateOne({}, { $set: { status: 'review' }, $unset: { submittedAt: 1, refusal: 1, pendingEdit: 1 } });
    assert.equal((await list()).length, 1);
    assert.equal((await approve()).status, 200);
  });

  test('is only for staff who check courses, and only for what waits', async () => {
    const draft = await review('get');
    assert.equal(draft.status, 404);
    await own('post', '/submit');
    const { version } = await opened();
    const finance = await addStaff('finance');
    for (const url of ['', `/${id}`, `/${id}/lessons/${id}/video`, `/${id}/resources/${id}/file`]) {
      assert.equal((await review('get', url, finance.cookie)).status, 403);
      assert.equal((await review('get', url, instructor.cookie)).status, 401);
      assert.equal((await review('get', url, null)).status, 401);
    }
    for (const action of ['approve', 'refuse']) {
      assert.equal((await decide(action, { version, reason: REASON }, finance.cookie)).status, 403);
      assert.equal((await decide(action, { version, reason: REASON }, instructor.cookie)).status, 401);
    }
  });
});

describe('a published course', () => {
  beforeEach(() => Course.updateOne({ _id: id }, { status: 'published' }));

  test('can be hidden and shown again without a review', async () => {
    assert.equal((await own('post', '/unpublish')).body.course.status, 'unpublished');
    assert.equal(await isVisible(), false);
    assert.equal((await own('post', '/unpublish')).status, 409);
    assert.equal((await own('post', '/publish')).body.course.status, 'published');
    assert.equal(await isVisible(), true);
  });

  test('stays locked while it is hidden, because its students can still open it', async () => {
    await own('post', '/unpublish');
    const { sections, lessons } = await saved();
    for (const call of [
      own('delete'),
      own('post', '/withdraw'),
      own('post', '/submit'),
      own('post', '/sections').send({ title: 'More' }),
      own('delete', `/lessons/${lessons[0].id}`),
      own('put', `/sections/${sections[0].id}`).send({ title: 'More' }),
    ]) {
      assert.equal((await call).status, 409);
    }
    const { course } = (await change({ title: 'New title' })).body;
    assert.deepEqual([course.title, course.pendingEdit.title], ['TypeScript basics', 'New title']);
  });

  test('waits for its day, or is published at once', async () => {
    const tomorrow = today(new Date(Date.now() + DAY));
    await Course.updateOne({ _id: id }, { publishOn: tomorrow });
    assert.equal((await own('get')).body.course.waitsUntil, tomorrow);
    assert.equal(await isVisible(), false);
    const { course } = (await own('post', '/publish')).body;
    assert.deepEqual([course.waitsUntil, course.publishOn], [null, null]);
    assert.equal(await isVisible(), true);
    await Course.updateOne({ _id: id }, { publishOn: today() });
    assert.equal(await isVisible(), true);
  });

  test('gets its new information when an admin approves it', async () => {
    await change({ title: 'New title', outcomes: ['Another one'] });
    const [{ kind, title }] = await list();
    assert.deepEqual([kind, title], ['information', 'TypeScript basics']);
    assert.equal((await opened()).pendingEdit.title, 'New title');
    assert.equal((await approve()).status, 200);
    const course = await saved();
    assert.deepEqual([course.title, [...course.outcomes], course.pendingEdit], ['New title', ['Another one'], null]);
    assert.equal(course.status, 'published');
  });

  test('keeps its old information when the new one is refused', async () => {
    await change({ title: 'New title' });
    const { version } = await opened();
    await refuse();
    const { course } = (await own('get')).body;
    assert.deepEqual([course.title, course.pendingEdit.title, course.pendingEdit.refusal], ['TypeScript basics', 'New title', REASON]);
    assert.deepEqual(await list(), []);
    assert.equal((await decide('approve', { version })).status, 404);

    await change({ title: 'Better title' });
    assert.equal((await decide('approve', { version })).status, 409);
    assert.equal((await approve()).status, 200);
    assert.equal((await saved()).title, 'Better title');
  });

  test('cannot be published or hidden by someone else, and a draft not at all', async () => {
    const other = await addUser(['instructor']);
    for (const action of ['publish', 'unpublish']) assert.equal((await own('post', `/${action}`, other.cookie)).status, 404);
    for (const status of ['draft', 'review']) {
      await Course.updateOne({ _id: id }, { status });
      for (const action of ['publish', 'unpublish']) assert.equal((await own('post', `/${action}`)).status, 409);
    }
  });
});
