import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { RECORDING_RULES } from '../src/config/liveClasses.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';
import LiveClass from '../src/models/LiveClass.js';
import User from '../src/models/User.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const MINUTE = 60_000;
const MODELS = [User, Course, Enrollment, LiveClass];

// The smallest file that has all parts of an MP4 video. lesson.test.js tests the check itself.
function box(name, ...content) {
  const data = Buffer.concat(content.map((part) => Buffer.from(part)));
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length + 8, 0);
  head.write(name, 4, 'latin1');
  return Buffer.concat([head, data]);
}
const mvhd = Buffer.alloc(100);
mvhd.writeUInt32BE(1000, 12);
mvhd.writeUInt32BE(3_480_000, 16);
const VIDEO = Buffer.concat([
  box('ftyp', 'isom', Buffer.alloc(4)),
  box('mdat', 'pictures'),
  box('moov', box('mvhd', mvhd), box('trak', box('mdia', box('hdlr', Buffer.alloc(8), 'vide', Buffer.alloc(12))))),
]);

let database;
let app;
let uploads;
let folder;
let teacher;
let student;
let course;
let count = 0;

async function addUser(roles) {
  count += 1;
  const user = await User.create({
    fullName: `User ${count}`,
    email: `user${count}@example.com`,
    passwordHash: 'not-used-here',
    roles,
    termsAcceptedAt: new Date(),
    emailVerified: true,
  });
  return { user, cookie: `session=${jwt.sign({}, SECRET, { subject: user.id, expiresIn: 60 })}` };
}
const send = (method, url, cookie) => {
  const call = request(app)[method](`/api${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const mine = (method, url, cookie = teacher.cookie) => send(method, `/instructor/live-classes${url}`, cookie);
const upload = (id, file = VIDEO, { name = 'class.mp4', cookie } = {}) =>
  mine('put', `/${id}/recording`, cookie)
    .set('Content-Type', 'application/octet-stream')
    .set('X-File-Name', encodeURIComponent(name))
    .send(file);
const share = (id, shared, cookie) => mine('put', `/${id}/recording/shared`, cookie).send({ shared });
const watch = (id, cookie = student.cookie) => send('get', `/student/classes/${id}/recording`, cookie).responseType('blob');
const openCourse = async () => (await send('get', `/student/learning/${course.id}`, student.cookie)).body.course;
// A class of one hour that ended some minutes ago.
const addClass = (endedAgo = 10, title = 'Hooks') => {
  const endsAt = new Date(Date.now() - endedAgo * MINUTE);
  const startsAt = new Date(endsAt.getTime() - 60 * MINUTE);
  return LiveClass.create({ course, instructor: teacher.user, title, startsAt, endsAt, meetingUrl: 'https://meet.example.com/abc' });
};
const files = () => readdir(folder).catch(() => []);

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await Promise.all(MODELS.map((model) => model.init()));
  uploads = await mkdtemp(path.join(tmpdir(), 'aelp-uploads-'));
  folder = `${uploads}-private`;
  process.env.UPLOADS_DIR = uploads;
  app = createApp({ videoLimit: 1000 });
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
  for (const name of [uploads, folder]) if (name) await rm(name, { recursive: true, force: true });
});

beforeEach(async () => {
  await Promise.all(MODELS.map((model) => model.deleteMany({})));
  for (const name of await files()) await rm(path.join(folder, name));
  teacher = await addUser(['instructor']);
  student = await addUser(['student']);
  course = await Course.create({
    title: 'React',
    instructor: teacher.user,
    category: new mongoose.Types.ObjectId(),
    level: 'Beginner',
    status: 'published',
  });
  await Enrollment.create({ user: student.user, course });
});

describe('the recording of a live class', () => {
  test('can be uploaded, watched and shared', async () => {
    const { id } = await addClass();
    await addClass(100, 'State');
    const { body } = await upload(id, VIDEO, { name: 'my class.MP4' }).expect(201);
    const { uploadedAt, ...recording } = body.liveClass.recording;
    assert.deepEqual(recording, { name: 'my class.mp4', size: VIDEO.length, duration: 3480, shared: false });
    const list = (await mine('get', '/recordings').expect(200)).body;
    assert.deepEqual([list.recorded.map(({ title }) => title), list.others.map(({ title }) => title)], [['Hooks'], ['State']]);
    const own = await mine('get', `/${id}/recording`).responseType('blob').expect(200);
    assert.ok(own.body.equals(VIDEO));

    // Students see nothing before it is shared.
    assert.equal((await watch(id)).status, 404);
    assert.deepEqual((await openCourse()).recordings, []);
    const room = async () => (await send('get', `/student/classes/${id}`, student.cookie)).body.liveClass;
    assert.equal((await room()).hasRecording, false);

    await share(id, true).expect(200);
    const seen = await watch(id).expect(200);
    assert.ok(seen.body.equals(VIDEO));
    assert.match(seen.headers['cache-control'], /no-store/);
    assert.equal((await watch(id).set('Range', 'bytes=0-9').expect(206)).body.length, 10);
    assert.equal((await room()).hasRecording, true);
    const [shown] = (await openCourse()).recordings;
    assert.deepEqual([shown.id, shown.title, shown.duration], [id, 'Hooks', 3480]);

    await share(id, false).expect(200);
    assert.equal((await watch(id)).status, 404);
    // Nobody gets the name on the disk.
    const [file] = await files();
    assert.ok(!JSON.stringify([body, list, shown]).includes(file));
  });

  test('is only for the own instructor and enrolled students', async () => {
    const { id } = await addClass();
    const stranger = await addUser(['instructor']);
    const visitor = await addUser(['student']);
    for (const [cookie, status] of [[stranger.cookie, 404], [student.cookie, 403], ['session=x', 401]]) {
      assert.equal((await upload(id, VIDEO, { cookie })).status, status);
    }
    assert.deepEqual(await files(), []);
    await upload(id).expect(201);
    await share(id, true).expect(200);
    for (const [cookie, status] of [[stranger.cookie, 404], [student.cookie, 403], ['session=x', 401]]) {
      assert.equal((await mine('get', `/${id}/recording`, cookie)).status, status);
      assert.equal((await share(id, false, cookie)).status, status);
      assert.equal((await mine('delete', `/${id}/recording`, cookie)).status, status);
    }
    assert.deepEqual((await mine('get', '/recordings', stranger.cookie)).body.recorded, []);
    assert.equal((await watch(id, visitor.cookie)).status, 404);
    assert.equal((await watch(id, 'session=x')).status, 401);
    await watch(id).expect(200);
  });

  test('refuses wrong files and classes, and keeps no file of them', async () => {
    const { id } = await addClass();
    assert.equal((await upload(id, Buffer.from('not a video'))).status, 400);
    assert.equal((await upload(id, VIDEO, { name: 'class.mov' })).status, 400);
    assert.equal((await upload((await addClass(-5, 'Running')).id)).status, 409);
    assert.equal((await upload('a'.repeat(24))).status, 404);
    for (const shared of ['true', 1, undefined]) assert.equal((await share(id, shared)).status, 400);
    assert.equal((await share(id, true)).status, 404);
    assert.equal((await mine('delete', `/${id}/recording`)).status, 404);
    assert.deepEqual(await files(), []);
  });

  test('exists once for each class', async () => {
    const { id } = await addClass();
    const answers = await Promise.all([upload(id), upload(id), upload(id)]);
    assert.deepEqual(answers.map(({ status }) => status).sort(), [201, 409, 409]);
    assert.equal((await upload(id)).status, 409);
    assert.equal((await files()).length, 1);
    await mine('delete', `/${id}/recording`).expect(200);
    assert.deepEqual(await files(), []);
    // A new one is not shared, also when the old one was.
    assert.equal((await upload(id).expect(201)).body.liveClass.recording.shared, false);
  });

  test('has a limit for all recordings together', async () => {
    const { id } = await addClass();
    const full = RECORDING_RULES.maxTotalMegabytes * 1024 * 1024 - VIDEO.length;
    const recording = { file: 'x.mp4', name: 'x.mp4', size: full + 1, uploadedAt: new Date() };
    const other = await addClass(200, 'Big');
    await LiveClass.updateOne({ _id: other._id }, { recording });
    assert.equal((await upload(id)).status, 409);
    await LiveClass.updateOne({ _id: other._id }, { 'recording.size': full });
    await upload(id).expect(201);
  });

  test('is deleted with its course', async () => {
    const { id } = await addClass();
    await upload(id).expect(201);
    await Course.updateOne({ _id: course._id }, { status: 'draft' });
    await send('delete', `/instructor/courses/${course.id}`, teacher.cookie).expect(200);
    assert.deepEqual([await LiveClass.countDocuments(), await files()], [0, []]);
  });
});
