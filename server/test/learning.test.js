import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';
import LiveClass from '../src/models/LiveClass.js';
import User from '../src/models/User.js';
import WishlistItem from '../src/models/WishlistItem.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const HOUR = 60 * 60 * 1000;

let database;
let app;
let uploads;
let student;
let teacher;
let course;
let count = 0;

async function addUser(roles, fullName = 'Ayesha Khan') {
  count += 1;
  const user = await User.create({
    fullName,
    email: `user${count}@example.com`,
    passwordHash: 'not-used-here',
    roles,
    termsAcceptedAt: new Date(),
    emailVerified: true,
  });
  return { user, cookie: `session=${jwt.sign({}, SECRET, { subject: user.id, expiresIn: 60 })}` };
}
const send = (method, url, cookie = student.cookie) => {
  const call = request(app)[method](`/api/student${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const enroll = (cookie, id = course.id) => send('post', `/courses/${id}/enroll`, cookie);
const learn = (url = '', cookie) => send('get', `/learning/${course.id}${url}`, cookie);
const videoUrl = (index) => `/lessons/${course.lessons[index].id}/video`;
const fileUrl = (index) => `/resources/${course.resources[index].id}/file`;
const stateOf = async (cookie) => (await send('get', `/courses/${course.id}/state`, cookie)).body;
const change = (changes) => Course.updateOne({ _id: course._id }, changes);
const addClass = (title, startsAt) =>
  LiveClass.create({
    course: course._id,
    instructor: teacher.user._id,
    title,
    startsAt,
    endsAt: new Date(startsAt.getTime() + HOUR),
    meetingUrl: 'https://meet.example.com/abc',
  });

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await Promise.all([Enrollment.init(), LiveClass.init()]);
  uploads = await mkdtemp(path.join(tmpdir(), 'aelp-uploads-'));
  await mkdir(`${uploads}-private`);
  await writeFile(path.join(`${uploads}-private`, 'a.mp4'), 'the video');
  await writeFile(path.join(`${uploads}-private`, 'b.pdf'), 'the file');
  process.env.UPLOADS_DIR = uploads;
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
  for (const folder of [uploads, `${uploads}-private`]) await rm(folder, { recursive: true, force: true });
});

// Every test starts with a published free course that nobody has joined.
beforeEach(async () => {
  await Promise.all([User, Course, Enrollment, LiveClass, WishlistItem].map((model) => model.deleteMany({})));
  student = await addUser(['student']);
  teacher = await addUser(['instructor', 'student'], 'Bilal Ahmed');
  const section = new mongoose.Types.ObjectId();
  const lesson = { section, file: 'a.mp4', name: 'mine.mp4', size: 9, duration: 480 };
  const resource = { name: 'sheet.pdf', file: 'b.pdf', type: 'pdf', size: 8 };
  course = await Course.create({
    title: 'React',
    instructor: teacher.user._id,
    category: new mongoose.Types.ObjectId(),
    level: 'Beginner',
    price: 0,
    status: 'published',
    sections: [{ _id: section, title: 'Start' }],
    lessons: [
      { ...lesson, title: 'Why?' },
      { ...lesson, title: 'Later', availableFrom: '2099-01-01' },
    ],
    resources: [
      { ...resource, title: 'Sheet', section },
      { ...resource, title: 'Locked', allowDownload: false },
    ],
  });
});

describe('enrolling in a free course', () => {
  test('gives the student the videos and files', async () => {
    for (const url of ['', videoUrl(0), fileUrl(0)]) assert.equal((await learn(url)).status, 404);
    await WishlistItem.create({ user: student.user._id, course: course._id });
    assert.deepEqual(await stateOf(), { enrolled: false, inWishlist: true });

    await enroll().expect(200);
    assert.deepEqual(await stateOf(), { enrolled: true, inWishlist: false });
    const { body } = await learn().expect(200);
    const { sections, lessons, resources, ...rest } = body.course;
    assert.deepEqual(rest, { id: course.id, title: 'React', instructor: 'Bilal Ahmed', liveClasses: [] });
    assert.deepEqual(lessons.map(({ title, isOpen }) => [title, isOpen]), [['Why?', true], ['Later', false]]);
    assert.deepEqual(lessons[0].section, sections[0].id);
    assert.deepEqual(resources.map(({ title, allowDownload }) => [title, allowDownload]), [['Sheet', true], ['Locked', false]]);
    assert.doesNotMatch(JSON.stringify(body), /a\.mp4|b\.pdf|mine\.mp4/);

    const video = await learn(videoUrl(0)).expect(200);
    assert.deepEqual([video.headers['content-type'], video.body.toString()], ['video/mp4', 'the video']);
    const file = await learn(fileUrl(0)).expect(200);
    assert.match(file.headers['content-disposition'], /attachment.*sheet\.pdf/);
  });

  test('happens once, also after many clicks', async () => {
    const answers = await Promise.all(Array.from({ length: 10 }, () => enroll()));
    assert.deepEqual([...new Set(answers.map(({ status }) => status))], [200]);
    assert.equal(await Enrollment.countDocuments(), 1);
    await enroll(teacher.cookie);
    const { body } = await request(app).get('/api/instructor/courses').set('Cookie', teacher.cookie);
    assert.equal(body.courses[0].students, 1);
  });

  test('is refused for a paid, hidden or own course', async () => {
    assert.equal((await enroll(teacher.cookie)).status, 409);
    await change({ price: 100 });
    assert.equal((await enroll().send({ price: 0 })).status, 409);
    for (const changes of [{ status: 'draft' }, { status: 'review' }, { status: 'unpublished' }, { publishOn: '2099-01-01' }]) {
      await change({ price: 0, status: 'published', publishOn: null, ...changes });
      assert.equal((await enroll()).status, 404);
    }
    for (const id of ['a'.repeat(24), 'x']) assert.equal((await enroll(undefined, id)).status, 404);
    assert.equal(await Enrollment.countDocuments(), 0);
  });

  test('is only for students', async () => {
    const freelancer = await addUser(['freelancer']);
    for (const [cookie, status] of [[freelancer.cookie, 403], [null, 401]]) {
      for (const call of [enroll(cookie), learn('', cookie), learn(videoUrl(0), cookie), learn(fileUrl(0), cookie)]) {
        assert.equal((await call).status, status);
      }
    }
  });
});

describe('the course of an enrolled student', () => {
  beforeEach(() => enroll().expect(200));

  test('keeps a later lesson and a locked file closed', async () => {
    assert.equal((await learn(videoUrl(1))).status, 403);
    assert.equal((await learn(fileUrl(1))).status, 403);
    for (const url of ['/lessons/x/video', '/resources/x/file']) assert.equal((await learn(url)).status, 404);
  });

  test('shows a PDF in the browser only when its download is allowed', async () => {
    const viewUrl = (index) => `/resources/${course.resources[index].id}/view`;
    const { headers, body } = await learn(viewUrl(0)).expect(200);
    assert.match(headers['content-disposition'], /^inline; filename="sheet\.pdf"/);
    assert.deepEqual([headers['content-type'], headers['x-content-type-options']], ['application/pdf', 'nosniff']);
    assert.equal(body.toString(), 'the file');
    assert.equal((await learn(viewUrl(1))).status, 403);
    // The download itself stays a download.
    assert.match((await learn(fileUrl(0))).headers['content-disposition'], /^attachment/);

    await change({ 'resources.0.type': 'zip' });
    assert.equal((await learn(viewUrl(0))).status, 409);
    assert.equal((await learn('/resources/x/view')).status, 404);
    const other = await addUser(['student']);
    assert.equal((await learn(viewUrl(0), other.cookie)).status, 404);
    assert.equal((await learn(viewUrl(0), null)).status, 401);
  });

  test('stays open after the course is unpublished or gets a price', async () => {
    await change({ status: 'unpublished', price: 5000 });
    for (const url of ['', videoUrl(0), fileUrl(0)]) assert.equal((await learn(url)).status, 200);
    await enroll().expect(200);
  });

  // Two sections. "How" was added last, but its section is the first one.
  async function useMoreLessons() {
    const [first, second] = [course.sections[0]._id, new mongoose.Types.ObjectId()];
    const { file, name, size } = course.lessons[0];
    const lesson = (title, section, more) => ({ title, section, file, name, size, ...more });
    course.sections.push({ _id: second, title: 'End' });
    course.lessons = [lesson('Why', first), lesson('Hooks', second), lesson('How', first)];
    await course.save();
  }
  const idOf = (title) => course.lessons.find((lesson) => lesson.title === title).id;
  const save = (title, done, cookie) =>
    send('put', `/learning/${course.id}/lessons/${idOf(title)}/progress`, cookie).send({ done });
  const list = async (cookie) => (await send('get', '/learning', cookie).expect(200)).body.courses;

  test('remembers the finished lessons and what comes next', async () => {
    await useMoreLessons();
    const { body } = await learn();
    assert.deepEqual(body.course.lessons.map(({ title }) => title), ['Why', 'How', 'Hooks']);
    assert.deepEqual(body.progress, { done: [], total: 3, next: { id: idOf('Why'), title: 'Why' }, isComplete: false });

    // Only opened: continue with the same lesson.
    assert.equal((await save('How')).body.progress.next.title, 'How');
    const { progress } = (await save('How', true)).body;
    assert.deepEqual([progress.done, progress.next.title], [[idOf('How')], 'Hooks']);
    await save('How', true);
    // The end is reached, so the lesson that was skipped is next.
    assert.equal((await save('Hooks', true)).body.progress.next.title, 'Why');
    const [mine] = await list();
    assert.deepEqual([mine.title, mine.instructor, mine.done.length, mine.isComplete], ['React', 'Bilal Ahmed', 2, false]);

    await save('Why', true);
    assert.deepEqual((await list()).map(({ next, isComplete }) => [next, isComplete]), [[null, true]]);
    await save('Why', false);
    assert.equal((await list())[0].isComplete, false);
  });

  test('remembers the second where the student stopped in each video', async () => {
    await useMoreLessons();
    const stop = (title, second, cookie) =>
      send('put', `/learning/${course.id}/lessons/${idOf(title)}/position`, cookie).send({ second });
    const places = async (cookie) => (await learn('', cookie)).body.course.lessons.map(({ position }) => position);
    assert.deepEqual(await places(), [0, 0, 0]);
    await Promise.all([stop('Why', 12).expect(200), stop('Hooks', 75).expect(200)]);
    await stop('Why', 30).expect(200);
    assert.deepEqual(await places(), [30, 0, 75]);

    // A finished video starts from the beginning. The others stay.
    await save('Why', true).expect(200);
    assert.deepEqual(await places(), [0, 0, 75]);
    await stop('Why', 5).expect(200);
    assert.deepEqual((await learn()).body.progress.done, [idOf('Why')]);

    for (const second of [undefined, null, '5', -1, 1.5, 1e9, { $gt: 0 }]) assert.equal((await stop('Why', second)).status, 400);
    const other = await addUser(['student']);
    assert.equal((await stop('Why', 9, other.cookie)).status, 404);
    await enroll(other.cookie).expect(200);
    assert.deepEqual(await places(other.cookie), [0, 0, 0]);
    assert.equal((await stop('Why', 9, null)).status, 401);
    assert.equal((await send('put', `/learning/${course.id}/lessons/x/position`).send({ second: 1 })).status, 404);
    // Enrollments from before this story have no places yet.
    await Enrollment.collection.updateMany({}, { $unset: { positions: 1 } });
    assert.deepEqual(await places(), [0, 0, 0]);
    await stop('Why', 7).expect(200);
    assert.deepEqual(await places(), [7, 0, 0]);
  });

  test('is not complete while a lesson opens later', async () => {
    const { progress } = (await save('Why?', true)).body;
    assert.deepEqual([progress.next, progress.total, progress.isComplete], [null, 2, false]);
    assert.equal((await save('Later', true)).status, 403);
    const later = `/learning/${course.id}/lessons/${idOf('Later')}/position`;
    assert.equal((await send('put', later).send({ second: 3 })).status, 403);
  });

  test('is in the list of its student only, the last opened first', async () => {
    const { _id, ...copy } = course.toObject();
    const second = await Course.create({ ...copy, title: 'Vue' });
    await enroll(undefined, second.id).expect(200);
    assert.deepEqual((await list()).map(({ title }) => title), ['Vue', 'React']);
    await save('Why?').expect(200);
    await change({ status: 'unpublished' });
    assert.deepEqual((await list()).map(({ title }) => title), ['React', 'Vue']);

    const other = await addUser(['student']);
    assert.deepEqual(await list(other.cookie), []);
    assert.equal((await save('Why?', true, other.cookie)).status, 404);
    assert.equal((await save('Why?', true, null)).status, 401);
    assert.equal((await send('put', `/learning/${course.id}/lessons/x/progress`)).status, 404);
  });

  test('is closed for everyone else', async () => {
    const other = await addUser(['student']);
    for (const url of ['', videoUrl(0), fileUrl(0)]) assert.equal((await learn(url, other.cookie)).status, 404);
  });

  test('has the coming live classes with their links', async () => {
    const now = Date.now();
    await addClass('Tomorrow', new Date(now + 24 * HOUR));
    await addClass('Running now', new Date(now - HOUR / 2));
    await addClass('Over', new Date(now - 5 * HOUR));
    const { liveClasses } = (await learn()).body.course;
    assert.deepEqual(liveClasses.map(({ title }) => title), ['Running now', 'Tomorrow']);
    assert.deepEqual([liveClasses[0].minutes, liveClasses[0].meetingUrl], [60, 'https://meet.example.com/abc']);
    // Nobody finds the link on the public page.
    assert.doesNotMatch(JSON.stringify((await request(app).get(`/api/courses/${course.id}`)).body), /meet\.example/);
  });
});
