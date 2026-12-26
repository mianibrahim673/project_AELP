import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Course from '../src/models/Course.js';
import User from '../src/models/User.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const UNKNOWN_ID = 'a'.repeat(24);
const MB = 1024 * 1024;

// Builds the boxes of an MP4 file.
function box(name, ...content) {
  const data = Buffer.concat(content.map((part) => Buffer.from(part)));
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length + 8, 0);
  head.write(name, 4, 'latin1');
  return Buffer.concat([head, data]);
}
function mvhd(seconds, version = 0) {
  const data = Buffer.alloc(100);
  data[0] = version;
  data.writeUInt32BE(1000, version ? 20 : 12);
  if (version) data.writeBigUInt64BE(BigInt(seconds * 1000), 24);
  else data.writeUInt32BE(seconds * 1000, 16);
  return box('mvhd', data);
}
const track = (type) => box('trak', box('mdia', box('hdlr', Buffer.alloc(8), type, Buffer.alloc(12))));
const mp4 = ({ brand = 'isom', seconds = 480, version = 0, type = 'vide', pictures = 'pictures' } = {}) =>
  Buffer.concat([
    box('ftyp', brand, Buffer.alloc(4)),
    box('mdat', pictures),
    box('moov', mvhd(seconds, version), track('soun'), track(type)),
  ]);
const VIDEO = mp4();

let database;
let app;
let uploads;
let folder;
let instructor;
let courseId;
let count = 0;

async function addUser(roles = ['instructor']) {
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
const addCourse = async (user) =>
  (await Course.create({ instructor: user._id, title: 'TypeScript basics', category: UNKNOWN_ID, level: 'Beginner' })).id;
const send = (method, url, cookie = instructor.cookie, client = request(app)) => {
  const call = client[method](`/api/instructor/courses/${courseId}${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const addSection = async (title) => (await send('post', '/sections').send({ title })).body.sections.at(-1).id;
const details = (changes) => ({ title: 'Why use types?', availableFrom: '', freePreview: false, ...changes });
const addLesson = async (section, title = 'Why use types?') =>
  (await send('post', '/lessons').send(details({ section, title }))).body.lessonId;
const upload = (id, file = VIDEO, { name = 'why-types.mp4', cookie, client } = {}) =>
  send('put', `/lessons/${id}/video`, cookie, client)
    .set('Content-Type', 'application/octet-stream')
    .set('X-File-Name', encodeURIComponent(name))
    .send(file);
const play = (id, cookie) => send('get', `/lessons/${id}/video`, cookie).responseType('blob');
const order = (sections, cookie) => send('put', '/outline', cookie).send({ sections });
const saved = () => Course.findById(courseId);
// The titles in their order: [['Start', 'One', 'Two'], ...]
const titles = ({ sections, lessons }) =>
  sections.map(({ id, title }) => [title, ...lessons.filter(({ section }) => section === id).map((lesson) => lesson.title)]);

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  uploads = await mkdtemp(path.join(tmpdir(), 'aelp-uploads-'));
  folder = `${uploads}-private`;
  await mkdir(folder);
  process.env.UPLOADS_DIR = uploads;
  app = createApp({ videoLimit: 1000 });
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
  for (const name of [uploads, folder]) if (name) await rm(name, { recursive: true, force: true });
});

beforeEach(async () => {
  await Promise.all([User, Course].map((model) => model.deleteMany({})));
  for (const name of await readdir(folder)) await rm(path.join(folder, name));
  instructor = await addUser();
  courseId = await addCourse(instructor.user);
});

describe('sections', () => {
  test('can be added, renamed and removed', async () => {
    const first = await addSection('  Getting   started ');
    const second = await addSection('More');
    assert.deepEqual((await send('get', '')).body.course.sections, [
      { id: first, title: 'Getting started' },
      { id: second, title: 'More' },
    ]);
    const renamed = await send('put', `/sections/${second}`).send({ title: 'Interfaces' });
    assert.deepEqual(titles(renamed.body), [['Getting started'], ['Interfaces']]);
    const removed = await send('delete', `/sections/${first}`);
    assert.deepEqual(titles(removed.body), [['Interfaces']]);
    assert.equal(removed.body.movedResources, 0);
    assert.equal((await send('delete', `/sections/${first}`)).status, 404);
    assert.equal((await send('put', `/sections/${first}`).send({ title: 'Gone' })).status, 404);
    assert.equal((await send('put', '/sections/x').send({ title: 'Gone' })).status, 404);
  });

  test('work in a draft from before lessons and files existed', async () => {
    await Course.collection.updateOne({}, { $unset: { sections: 1, lessons: 1, resources: 1 } });
    assert.equal((await order([])).status, 200);
    await Course.collection.updateOne({}, { $unset: { sections: 1, lessons: 1, resources: 1 } });
    const id = await addSection('Start');
    await Course.collection.updateOne({}, { $unset: { lessons: 1, resources: 1 } });
    assert.equal((await send('delete', `/sections/${id}`)).status, 200);
    await addLesson(await addSection('Again'));
    assert.deepEqual(titles((await send('get', '')).body.course), [['Again', 'Why use types?']]);
  });

  test('with lessons cannot be removed, so no video is lost by accident', async () => {
    const id = await addSection('Start');
    const lesson = await addLesson(id);
    assert.equal((await send('delete', `/sections/${id}`)).status, 409);
    await send('delete', `/lessons/${lesson}`);
    assert.equal((await send('delete', `/sections/${id}`)).status, 200);
  });

  test('need a title and have a limit', async () => {
    for (const title of ['', '  ', 'x'.repeat(101), null, ['a']]) {
      assert.equal((await send('post', '/sections').send({ title })).status, 400);
    }
    await Course.updateOne({ _id: courseId }, { sections: Array.from({ length: 19 }, () => ({ title: 'a' })) });
    assert.equal((await send('post', '/sections').send({ title: 'Last' })).status, 201);
    assert.equal((await send('post', '/sections').send({ title: 'Too many' })).status, 409);
  });
});

describe('lessons', () => {
  test('are saved before their video, and can be changed', async () => {
    const start = await addSection('Start');
    const more = await addSection('More');
    const id = await addLesson(start);
    const [lesson] = (await send('get', '')).body.course.lessons;
    assert.deepEqual(lesson, {
      id,
      title: 'Why use types?',
      section: start,
      availableFrom: null,
      freePreview: false,
      video: null,
    });
    const changed = await send('put', `/lessons/${id}`).send(
      details({ title: 'New', section: more, availableFrom: '2099-01-01', freePreview: true }),
    );
    assert.equal(changed.status, 200);
    assert.deepEqual(changed.body.lessons, [
      { ...lesson, title: 'New', section: more, availableFrom: '2099-01-01', freePreview: true },
    ]);
  });

  test('refuse wrong details', async () => {
    const section = await addSection('Start');
    const id = await addLesson(section);
    const wrong = {
      title: ['', 'x'.repeat(101), { $ne: null }],
      section: ['', 'x', null, UNKNOWN_ID, { $ne: null }],
      availableFrom: ['2020-01-01', '2099-02-30', 'soon'],
      freePreview: [undefined, 'yes'],
    };
    for (const [field, values] of Object.entries(wrong)) {
      for (const value of values) {
        const body = details({ section, [field]: value });
        for (const response of [await send('post', '/lessons').send(body), await send('put', `/lessons/${id}`).send(body)]) {
          assert.equal(response.status, 400, `${field}: ${JSON.stringify(value)}`);
          assert.deepEqual(Object.keys(response.body.fields), [field]);
        }
      }
    }
    // A saved day may stay after it has passed.
    await Course.updateOne({ _id: courseId }, { 'lessons.0.availableFrom': '2020-01-01' });
    assert.equal((await send('put', `/lessons/${id}`).send(details({ section, availableFrom: '2020-01-01' }))).status, 200);
    assert.equal((await saved()).lessons.length, 1);
  });

  test('can still become a free preview after publishing, but nothing else changes', async () => {
    const id = await addLesson(await addSection('Start'));
    await upload(id);
    const setPreview = (body, cookie) => send('put', `/lessons/${id}/preview`, cookie).send(body);
    const watch = async () => (await request(app).get(`/api/courses/${courseId}/lessons/${id}/preview`)).status;
    const other = await addUser();
    const student = await addUser(['student']);

    for (const status of ['published', 'unpublished']) {
      await Course.updateOne({ _id: courseId }, { status });
      const before = (await saved()).toObject();
      const extra = { title: 'New', section: UNKNOWN_ID, availableFrom: '2099-01-01', file: 'x.mp4', status: 'draft', price: 1 };
      const answer = await setPreview({ ...extra, freePreview: true });
      assert.equal(answer.status, 200);
      assert.equal(answer.body.lessons[0].freePreview, true);
      const after = (await saved()).toObject();
      assert.equal(after.lessons[0].freePreview, true);
      after.lessons[0].freePreview = false;
      assert.deepEqual({ ...after, updatedAt: null }, { ...before, updatedAt: null });
      // An unpublished course has no page for visitors.
      assert.equal(await watch(), status === 'published' ? 200 : 404);

      assert.equal((await setPreview({ freePreview: false }, other.cookie)).status, 404);
      assert.equal((await setPreview({ freePreview: false }, student.cookie)).status, 403);
      assert.equal((await setPreview({ freePreview: false }, null)).status, 401);
      for (const freePreview of [undefined, 'false', null, 1]) assert.equal((await setPreview({ freePreview })).status, 400);
      assert.equal((await send('put', `/lessons/${UNKNOWN_ID}/preview`).send({ freePreview: false })).status, 404);
      // The normal way to change a lesson stays closed.
      const { section } = answer.body.lessons[0];
      assert.equal((await send('put', `/lessons/${id}`).send(details({ section }))).status, 409);
      assert.equal((await saved()).lessons[0].freePreview, true);

      assert.equal((await setPreview({ freePreview: false })).status, 200);
      assert.equal(await watch(), 404);
    }

    await Course.updateOne({ _id: courseId }, { status: 'review' });
    const refused = await setPreview({ freePreview: true });
    assert.equal(refused.status, 409);
    assert.match(refused.body.message ?? refused.body.error, /in review/);
    assert.equal((await saved()).lessons[0].freePreview, false);
  });

  test('have a limit for each course', async () => {
    const section = await addSection('Start');
    await Course.updateOne({ _id: courseId }, { lessons: Array.from({ length: 49 }, () => ({ title: 'a', section })) });
    assert.equal((await send('post', '/lessons').send(details({ section }))).status, 201);
    assert.equal((await send('post', '/lessons').send(details({ section }))).status, 409);
  });

  test('keep their order, also when they move to another section', async () => {
    const start = await addSection('Start');
    const more = await addSection('More');
    const [one, two, three] = [await addLesson(start, 'One'), await addLesson(start, 'Two'), await addLesson(more, 'Three')];
    await upload(two);
    const before = (await saved()).updatedAt;

    const response = await order([{ id: more, lessons: [two, three] }, { id: start, lessons: [one] }]);
    assert.equal(response.status, 200);
    const expected = [['More', 'Two', 'Three'], ['Start', 'One']];
    assert.deepEqual(titles(response.body), expected);
    const { course } = (await send('get', '')).body;
    assert.deepEqual(titles(course), expected);
    // The moved lesson still has everything, and the course counts as changed.
    assert.equal(course.lessons[0].video.name, 'why-types.mp4');
    assert.equal((await play(two)).status, 200);
    assert.ok((await saved()).updatedAt > before);

    // Not the exact list: something missing, unknown, twice or not a list.
    const wrong = [
      [409, [{ id: more, lessons: [two, three] }]],
      [409, [{ id: more, lessons: [two] }, { id: start, lessons: [one] }]],
      [409, [{ id: more, lessons: [two, three, UNKNOWN_ID] }, { id: start, lessons: [one] }]],
      [400, [{ id: more, lessons: [two, three, one] }, { id: start, lessons: [one] }]],
      [400, [{ id: more, lessons: [two, three, one] }, { id: more, lessons: [] }]],
      [400, [{ id: more }, { id: start, lessons: [one] }]],
      [400, [{ id: { $ne: null }, lessons: [] }]],
      [400, 'all'],
      [400, undefined],
    ];
    for (const [status, sections] of wrong) assert.equal((await order(sections)).status, status, JSON.stringify(sections));
    assert.deepEqual(titles((await send('get', '')).body.course), expected);
  });

  test('need a video each before the course can be submitted', async () => {
    const need = async () => (await send('get', '')).body.course.checklist[1];
    assert.deepEqual(await need(), { label: 'At least one lesson', need: 'At least one lesson', done: false });
    const section = await addSection('Start');
    const [one, two] = [await addLesson(section), await addLesson(section)];
    await upload(one);
    assert.deepEqual(await need(), { label: 'At least one lesson', need: 'A video in every lesson', done: false });
    await upload(two);
    assert.equal((await need()).done, true);
  });
});

describe('videos', () => {
  let id;
  beforeEach(async () => {
    id = await addLesson(await addSection('Start'));
  });

  test('are saved privately with their length, and can be played from any place', async () => {
    const response = await upload(id, VIDEO, { name: 'سبق ۱.mp4' });
    assert.equal(response.status, 200);
    const { uploadedAt, ...video } = response.body.lessons[0].video;
    assert.ok(uploadedAt);
    assert.deepEqual(video, { name: 'سبق ۱.mp4', size: VIDEO.length, duration: 480 });
    const [file] = await readdir(folder);
    assert.equal(JSON.stringify(response.body).includes(file), false);

    const all = await play(id);
    assert.equal(all.status, 200);
    assert.deepEqual(all.body, VIDEO);
    assert.equal(all.headers['content-type'], 'video/mp4');
    assert.equal(all.headers['cache-control'], 'private, no-store');
    assert.equal(all.headers['x-content-type-options'], 'nosniff');
    assert.equal(all.headers['accept-ranges'], 'bytes');

    const part = await play(id).set('Range', 'bytes=10-19');
    assert.equal(part.status, 206);
    assert.deepEqual(part.body, VIDEO.subarray(10, 20));
    assert.equal(part.headers['content-range'], `bytes 10-19/${VIDEO.length}`);
    assert.deepEqual((await play(id).set('Range', 'bytes=-5')).body, VIDEO.subarray(-5));
    assert.equal((await play(id).set('Range', 'bytes=99999-')).status, 416);
    assert.equal((await request(app).get(`/api/files/${file}`)).status, 404);
  });

  test('can have a long length, or none', async () => {
    const lengths = [[mp4({ seconds: 90, version: 1 }), 90], [mp4({ seconds: 0 }), null], [mp4({ seconds: 0.4 }), 0]];
    for (const [file, duration] of lengths) {
      const response = await upload(id, file);
      assert.equal(response.status, 200);
      assert.equal(response.body.lessons[0].video.duration, duration);
    }
  });

  test('replace the old one only when the new one is fine', async () => {
    await upload(id);
    const [first] = await readdir(folder);
    assert.equal((await upload(id, Buffer.from('broken'))).status, 400);
    assert.deepEqual(await readdir(folder), [first]);
    assert.equal((await play(id)).status, 200);

    const longer = mp4({ pictures: 'other pictures' });
    assert.equal((await upload(id, longer)).status, 200);
    const files = await readdir(folder);
    assert.equal(files.length, 1);
    assert.notEqual(files[0], first);
    assert.deepEqual((await play(id)).body, longer);
  });

  test('are deleted with the lesson and with the draft', async () => {
    const second = await addLesson((await saved()).sections[0].id);
    await upload(id);
    await upload(second);
    const removed = await send('delete', `/lessons/${id}`);
    assert.deepEqual(removed.body.lessons.map((lesson) => lesson.id), [second]);
    assert.equal((await readdir(folder)).length, 1);
    for (const response of [await play(id), await upload(id), await send('delete', `/lessons/${id}`), await play('x')]) {
      assert.equal(response.status, 404);
    }
    assert.equal((await send('delete', '')).status, 200);
    assert.deepEqual(await readdir(folder), []);
  });

  test('are refused when they are not a working MP4', async () => {
    const huge = box('mdat', 'x');
    huge.writeUInt32BE(0xffffffff, 0);
    const zero = box('mdat', 'x');
    zero.writeUInt32BE(4, 0);
    const long = Buffer.concat([box('mdat', Buffer.alloc(8, 0xff))]);
    long.writeUInt32BE(1, 0);
    const start = box('ftyp', 'isom', Buffer.alloc(4));
    const wrong = {
      text: Buffer.from('not a video at all'),
      cut: VIDEO.subarray(0, -40),
      'only sound': mp4({ type: 'soun' }),
      mov: mp4({ brand: 'qt  ' }),
      'no pictures': Buffer.concat([start, box('moov', mvhd(5), track('vide'))]),
      'no description': Buffer.concat([start, box('mdat', 'x')]),
      'no start': VIDEO.subarray(16),
      'length too big': Buffer.concat([start, huge]),
      'length too small': Buffer.concat([start, zero]),
      'long length too big': Buffer.concat([start, long]),
      'too many boxes': Buffer.concat([VIDEO, ...Array.from({ length: 20_001 }, () => box('free'))]),
    };
    for (const [name, file] of Object.entries(wrong)) {
      const response = await upload(id, file);
      assert.equal(response.status, 400, name);
      assert.match(response.body.message, /not a working MP4/, name);
    }
    for (const name of ['video.mov', 'video.mp4.exe', 'video']) {
      assert.equal((await upload(id, VIDEO, { name })).status, 400, name);
    }
    assert.deepEqual(await readdir(folder), []);
    assert.equal((await saved()).lessons[0].file, null);
  });

  test('have a limit for the total size, without counting the replaced one', async () => {
    const { section } = (await saved()).lessons[0];
    const other = { title: 'a', section, file: 'a.mp4' };
    const fill = (size) => Course.updateOne({ _id: courseId }, { $set: { 'lessons.1': { ...other, size } } });
    await fill(5000 * MB);
    assert.equal((await upload(id)).status, 409);
    await fill(5000 * MB - VIDEO.length);
    assert.equal((await upload(id)).status, 200);
    assert.equal((await upload(id)).status, 200);
    assert.equal((await readdir(folder)).length, 1);
  });

  test('have a limit for uploads in a short time', async () => {
    const client = request(createApp({ videoLimit: 1 }));
    assert.equal((await upload(id, VIDEO, { client })).status, 200);
    assert.equal((await upload(id, VIDEO, { client })).status, 429);
  });
});

describe('access', () => {
  // Every request that changes lessons.
  const changes = (section, lesson, cookie) => [
    send('post', '/sections', cookie).send({ title: 'New' }),
    send('put', `/sections/${section}`, cookie).send({ title: 'New' }),
    send('delete', `/sections/${section}`, cookie),
    send('post', '/lessons', cookie).send(details({ section })),
    send('put', `/lessons/${lesson}`, cookie).send(details({ section, title: 'New' })),
    send('delete', `/lessons/${lesson}`, cookie),
    upload(lesson, VIDEO, { cookie }),
    order([{ id: section, lessons: [lesson] }], cookie),
  ];

  test('only the instructor of the course can change or play', async () => {
    const section = await addSection('Start');
    const lesson = await addLesson(section);
    await upload(lesson);
    const before = JSON.stringify(await saved());
    const other = await addUser();
    const student = await addUser(['student', 'admin']);
    for (const [cookie, status] of [[other.cookie, 404], [student.cookie, 403], ['', 401]]) {
      for (const call of [...changes(section, lesson, cookie), play(lesson, cookie)]) assert.equal((await call).status, status);
    }
    assert.equal(JSON.stringify(await saved()), before);
    assert.equal((await readdir(folder)).length, 1);
  });

  test('nothing changes while the course is in review, but videos can be played', async () => {
    const section = await addSection('Start');
    const lesson = await addLesson(section);
    await upload(lesson);
    await Course.updateOne({ _id: courseId }, { status: 'review' });
    const before = JSON.stringify(await saved());
    for (const call of changes(section, lesson)) {
      const response = await call;
      assert.equal(response.status, 409);
      assert.match(response.body.message, /in review/);
    }
    assert.equal(JSON.stringify(await saved()), before);
    assert.equal((await play(lesson)).status, 200);
    assert.equal((await readdir(folder)).length, 1);
  });
});

describe('large videos', () => {
  let server;
  let id;
  before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
  });
  after(() => server.close());
  beforeEach(async () => {
    id = await addLesson(await addSection('Start'));
  });

  // An upload that says its size but does not send everything by itself.
  function start(size) {
    const call = http.request({
      port: server.address().port,
      method: 'PUT',
      path: `/api/instructor/courses/${courseId}/lessons/${id}/video`,
      headers: {
        Cookie: instructor.cookie,
        'Content-Type': 'application/octet-stream',
        'X-File-Name': 'big.mp4',
        'Content-Length': size,
      },
    });
    call.on('error', () => {});
    return call;
  }
  const waitFor = async (check) => {
    for (let i = 0; i < 100; i += 1) {
      if (await check()) return;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    assert.fail('waited too long');
  };

  test('are refused by their size before they are read', async () => {
    const call = start(500 * MB + 1);
    const answer = new Promise((resolve) => call.once('response', resolve));
    call.write('x');
    assert.equal((await answer).statusCode, 413);
    call.destroy();
    assert.deepEqual(await readdir(folder), []);
  });

  test('never fill the memory', async () => {
    const size = 200 * MB;
    const head = box('ftyp', 'isom', Buffer.alloc(4));
    const end = box('moov', mvhd(60), track('vide'));
    const middle = Buffer.alloc(8);
    middle.writeUInt32BE(size - head.length - end.length, 0);
    middle.write('mdat', 4);

    const call = start(size);
    const answer = new Promise((resolve) => call.once('response', resolve));
    const used = process.memoryUsage().rss;
    let most = 0;
    const write = async (part) => {
      if (!call.write(part)) await new Promise((resolve) => call.once('drain', resolve));
      most = Math.max(most, process.memoryUsage().rss - used);
    };
    await write(head);
    await write(middle);
    const piece = Buffer.alloc(MB);
    let left = size - head.length - end.length - middle.length;
    for (; left > MB; left -= MB) await write(piece);
    await write(piece.subarray(0, left));
    call.end(end);
    assert.equal((await answer).statusCode, 200);
    assert.ok(most < 120 * MB, `${Math.round(most / MB)} MB more memory`);
    assert.equal((await saved()).lessons[0].duration, 60);
  });

  test('leave nothing behind when the upload stops, and the old video stays', async () => {
    await upload(id);
    const [old] = await readdir(folder);
    const call = start(10 * MB);
    call.write(Buffer.alloc(MB));
    await waitFor(async () => (await readdir(folder)).some((name) => name.endsWith('.part')));
    call.destroy();
    await waitFor(async () => (await readdir(folder)).length === 1);
    assert.deepEqual(await readdir(folder), [old]);
    assert.equal((await play(id)).status, 200);
  });

  test('leave nothing behind when the lesson is removed during the upload', async () => {
    const call = start(VIDEO.length);
    const answer = new Promise((resolve) => call.once('response', resolve));
    call.write(VIDEO.subarray(0, 10));
    await waitFor(async () => (await readdir(folder)).length === 1);
    assert.equal((await send('delete', `/lessons/${id}`)).status, 200);
    call.end(VIDEO.subarray(10));
    assert.equal((await answer).statusCode, 404);
    assert.deepEqual(await readdir(folder), []);
  });
});
