import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Course from '../src/models/Course.js';
import LiveClass from '../src/models/LiveClass.js';
import User from '../src/models/User.js';
import { today } from '../src/utils/day.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const UNKNOWN_ID = 'a'.repeat(24);
const DAY = 24 * 60 * 60 * 1000;
const LINK = 'https://meet.google.com/abc-defg-hij';
const inDays = (days) => today(new Date(Date.now() + days * DAY));

let database;
let app;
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
const addCourse = async (user, title = 'React basics') =>
  (await Course.create({ instructor: user._id, title, category: UNKNOWN_ID, level: 'Beginner' })).id;
const send = (method, url = '', cookie = instructor.cookie) => {
  const call = request(app)[method](`/api/instructor/live-classes${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const details = (changes) => ({
  course: courseId,
  title: 'Hooks in practice',
  date: inDays(3),
  time: '18:00',
  minutes: 60,
  meetingUrl: LINK,
  ...changes,
});
const add = (changes, cookie) => send('post', '', cookie).send(details(changes));
// A class that is already in the database, for times that a form does not accept.
const place = async (startsIn, minutes = 60) => {
  const startsAt = new Date(Date.now() + startsIn * 60_000);
  return LiveClass.create({
    course: courseId,
    instructor: instructor.user._id,
    title: 'Placed',
    startsAt,
    endsAt: new Date(startsAt.getTime() + minutes * 60_000),
    meetingUrl: LINK,
  });
};

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await LiveClass.init();
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

beforeEach(async () => {
  await Promise.all([User, Course, LiveClass].map((model) => model.deleteMany({})));
  instructor = await addUser();
  courseId = await addCourse(instructor.user);
});

describe('scheduling a class', () => {
  test('saves the moment in Pakistan time', async () => {
    const date = inDays(3);
    const { status, body } = await add({ title: '  Hooks   in practice ', date, minutes: 90 });
    assert.equal(status, 201);
    const { id, ...rest } = body.liveClass;
    assert.deepEqual(rest, {
      title: 'Hooks in practice',
      course: { id: courseId, title: 'React basics' },
      group: null,
      startsAt: `${date}T13:00:00.000Z`,
      endsAt: `${date}T14:30:00.000Z`,
      minutes: 90,
      meetingUrl: LINK,
    });
    assert.equal((await send('get')).body.classes[0].id, id);
  });

  test('refuses wrong details with a message for each field', async () => {
    for (const [changes, field] of [
      [{ title: 'ab' }, 'title'],
      [{ title: { $gt: '' } }, 'title'],
      [{ date: '2026-02-30' }, 'date'],
      [{ date: '' }, 'date'],
      [{ date: inDays(400) }, 'date'],
      [{ date: inDays(-1) }, 'time'],
      [{ date: today(), time: '00:00' }, 'time'],
      [{ time: '24:00' }, 'time'],
      [{ time: '6:00' }, 'time'],
      [{ minutes: 61 }, 'minutes'],
      [{ minutes: '60' }, 'minutes'],
      [{ meetingUrl: '' }, 'meetingUrl'],
      [{ meetingUrl: 'http://meet.google.com/abc' }, 'meetingUrl'],
      [{ meetingUrl: 'javascript:alert(1)' }, 'meetingUrl'],
      [{ meetingUrl: 'https://user:secret@example.com' }, 'meetingUrl'],
      [{ meetingUrl: `https://example.com/${'a'.repeat(500)}` }, 'meetingUrl'],
      [{ course: 'x' }, 'course'],
      [{ course: UNKNOWN_ID }, 'course'],
    ]) {
      const { status, body } = await add(changes);
      assert.equal(status, 400, JSON.stringify(changes));
      assert.deepEqual(Object.keys(body.fields), [field], JSON.stringify(changes));
    }
    assert.equal(await LiveClass.countDocuments(), 0);
  });

  test("refuses another instructor's course", async () => {
    const other = await addUser();
    assert.equal((await add({ course: await addCourse(other.user) })).status, 400);
  });

  test('refuses two classes at the same time, also across courses', async () => {
    await add();
    const second = await addCourse(instructor.user, 'Node basics');
    for (const time of ['18:00', '17:30', '18:59']) {
      const { status, body } = await add({ course: second, time });
      assert.equal(status, 409, time);
      assert.ok(body.fields.time);
    }
    // Right before and right after are fine, and so is another instructor.
    assert.equal((await add({ time: '17:00' })).status, 201);
    assert.equal((await add({ time: '19:00' })).status, 201);
    const other = await addUser();
    assert.equal((await add({ course: await addCourse(other.user) }, other.cookie)).status, 201);
  });

  test('saves a double click once', async () => {
    const answers = await Promise.all(Array.from({ length: 5 }, () => add()));
    assert.deepEqual(answers.map(({ status }) => status).sort(), [201, 409, 409, 409, 409]);
    assert.equal(await LiveClass.countDocuments(), 1);
  });

  test('stops at 100 upcoming classes', async () => {
    const start = Date.now() + 10 * DAY;
    await LiveClass.insertMany(
      Array.from({ length: 100 }, (_, i) => ({
        course: courseId,
        instructor: instructor.user._id,
        title: 'Many',
        startsAt: new Date(start + i * 3_600_000),
        endsAt: new Date(start + (i + 1) * 3_600_000),
        meetingUrl: LINK,
      })),
    );
    assert.equal((await add()).status, 409);
  });
});

describe('the list', () => {
  test('has the next class first, then the past ones from the latest', async () => {
    const ids = [];
    for (const startsIn of [60, -30, -120, -600, 600]) ids.push((await place(startsIn)).id);
    const { body } = await send('get');
    assert.deepEqual(body.classes.map(({ id }) => ids.indexOf(id)), [1, 0, 4, 2, 3]);
    assert.deepEqual(body.courses, [{ id: courseId, title: 'React basics', groups: [] }]);
    assert.ok(body.rules.minutes.includes(60));
  });

  test('has only own classes and courses', async () => {
    await add();
    const other = await addUser();
    const { body } = await send('get', '', other.cookie);
    assert.deepEqual([body.classes, body.courses], [[], []]);
  });
});

describe('changing a class', () => {
  test('saves the details but never the course', async () => {
    const { id } = (await add()).body.liveClass;
    const second = await addCourse(instructor.user, 'Node basics');
    const { status, body } = await send('put', `/${id}`).send(details({ course: second, title: 'New topic', time: '18:30' }));
    assert.equal(status, 200);
    assert.equal(body.liveClass.title, 'New topic');
    assert.match(body.liveClass.startsAt, /T13:30/);
    assert.equal(body.liveClass.course.id, courseId);
  });

  test('refuses the time of another class', async () => {
    await add();
    const { id } = (await add({ time: '20:00' })).body.liveClass;
    assert.equal((await send('put', `/${id}`).send(details())).status, 409);
    assert.equal((await send('put', `/${id}`).send(details({ title: 'x' }))).status, 400);
  });

  test('is not possible after it has started', async () => {
    for (const startsIn of [-10, -300]) {
      const { id } = await place(startsIn);
      assert.equal((await send('put', `/${id}`).send(details())).status, 409);
      assert.equal((await send('delete', `/${id}`)).status, 409);
    }
    assert.equal(await LiveClass.countDocuments(), 2);
  });

  test('can cancel it', async () => {
    const { id } = (await add()).body.liveClass;
    assert.equal((await send('delete', `/${id}`)).status, 200);
    assert.equal((await send('delete', `/${id}`)).status, 404);
  });
});

test('nobody else can use the classes', async () => {
  const { id } = (await add()).body.liveClass;
  const other = await addUser();
  const student = await addUser(['student']);
  const calls = [['get', ''], ['post', ''], ['put', `/${id}`], ['delete', `/${id}`]];
  for (const [method, url] of calls) {
    assert.equal((await send(method, url, null)).status, 401);
    assert.equal((await send(method, url, student.cookie)).status, 403);
  }
  for (const url of [`/${id}`, `/${UNKNOWN_ID}`, '/x']) {
    assert.equal((await send('put', url, other.cookie).send(details())).status, 404);
    assert.equal((await send('delete', url, other.cookie)).status, 404);
  }
  assert.equal(await LiveClass.countDocuments(), 1);
});

test('deleting a course deletes its classes', async () => {
  await add();
  const second = await addCourse(instructor.user, 'Node basics');
  await add({ course: second, time: '20:00' });
  await request(app).delete(`/api/instructor/courses/${courseId}`).set('Cookie', instructor.cookie).expect(200);
  assert.deepEqual((await LiveClass.find()).map(({ course }) => String(course)), [second]);
});
