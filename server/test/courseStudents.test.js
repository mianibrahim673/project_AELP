import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';
import User from '../src/models/User.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const MODELS = [User, Course, Enrollment];

let database;
let app;
let teacher;
let course;
let count = 0;

async function addUser(roles, fullName) {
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
const enroll = async (fullName, more) => {
  const one = await addUser(['student'], fullName);
  await Enrollment.create({ user: one.user, course, ...more });
  return one;
};
const send = (method, url, cookie) => {
  const call = request(app)[method](`/api${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const list = (cookie = teacher.cookie, id = course.id) => send('get', `/instructor/courses/${id}/students`, cookie);

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await Promise.all(MODELS.map((model) => model.init()));
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

beforeEach(async () => {
  await Promise.all(MODELS.map((model) => model.deleteMany({})));
  teacher = await addUser(['instructor'], 'Bilal Ahmed');
  const section = new mongoose.Types.ObjectId();
  course = await Course.create({
    title: 'React',
    instructor: teacher.user,
    category: new mongoose.Types.ObjectId(),
    level: 'Beginner',
    status: 'published',
    sections: [{ _id: section, title: 'Start' }],
    lessons: ['One', 'Two'].map((title) => ({ title, section, file: 'x.mp4', name: 'x.mp4', size: 1, duration: 60 })),
  });
});

describe('the students of a course', () => {
  test('have their progress, sorted by name', async () => {
    const [one, two] = course.lessons.map(({ _id }) => _id);
    const createdAt = new Date('2026-12-01T10:00:00Z');
    const openedAt = new Date('2026-12-20T10:00:00Z');
    await enroll('Usman Raza', { createdAt });
    // The third one is a lesson that is not in the course any more.
    await enroll('ayesha khan', { createdAt, openedAt, lastLesson: two, done: [one, two, new mongoose.Types.ObjectId()] });
    await enroll('Hina Shah', { createdAt, openedAt, lastLesson: one, done: [one] });
    const { body } = await list().expect(200);
    assert.deepEqual(body.course, { id: course.id, title: 'React', lessons: 2 });
    const joinedAt = createdAt.toISOString();
    const lastActiveAt = openedAt.toISOString();
    assert.deepEqual(body.students.map(({ id, ...rest }) => rest), [
      { name: 'ayesha khan', group: null, joinedAt, done: 2, quizAverage: null, lastActiveAt },
      { name: 'Hina Shah', group: null, joinedAt, done: 1, quizAverage: null, lastActiveAt },
      { name: 'Usman Raza', group: null, joinedAt, done: 0, quizAverage: null, lastActiveAt: null },
    ]);
    assert.doesNotMatch(JSON.stringify(body), /@|email|x\.mp4/);
  });

  test('change when a student opens and finishes a lesson', async () => {
    const { cookie } = await enroll('Mina');
    const url = `/student/learning/${course.id}/lessons/${course.lessons[0].id}/progress`;
    await send('put', url, cookie).send({}).expect(200);
    let [student] = (await list()).body.students;
    assert.equal(student.done, 0);
    assert.ok(Date.now() - Date.parse(student.lastActiveAt) < 60_000);
    await send('put', url, cookie).send({ done: true }).expect(200);
    [student] = (await list()).body.students;
    assert.equal(student.done, 1);
  });

  test('stay in the list without an account and in an unpublished course', async () => {
    const { user } = await enroll('Mina');
    await User.deleteOne({ _id: user._id });
    await Course.updateOne({}, { status: 'unpublished' });
    assert.deepEqual((await list()).body.students.map(({ name }) => name), ['Deleted account']);
  });

  test('are only for the own instructor', async () => {
    const student = await enroll('Mina');
    const stranger = await addUser(['instructor'], 'Sara Malik');
    for (const [cookie, status] of [[stranger.cookie, 404], [student.cookie, 403], [null, 401]]) {
      assert.equal((await send('get', `/instructor/courses/${course.id}/students`, cookie)).status, status);
    }
    assert.equal((await list(undefined, 'x')).status, 404);
  });
});
