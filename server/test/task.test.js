import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';
import Task from '../src/models/Task.js';
import User from '../src/models/User.js';
import { today } from '../src/utils/day.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const UNKNOWN_ID = 'a'.repeat(24);
const MODELS = [User, Course, Enrollment, Task];

let database;
let app;
let teacher;
let student;
let course;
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
const addCourse = ({ user }, changes) =>
  Course.create({ title: 'React', instructor: user, category: UNKNOWN_ID, level: 'Beginner', status: 'published', ...changes });
const call = (method, url, who) => {
  const sent = request(app)[method](`/api${url}`);
  return who ? sent.set('Cookie', who.cookie) : sent;
};
const send = (method, url = '', who = teacher) => call(method, `/instructor/tasks${url}`, who);
const read = (id, who = student) => call('get', `/student/tasks/${id}`, who);
const form = (changes) => ({
  course: course.id,
  title: 'To-do app',
  instructions: 'Build a small to-do app.\n\nSend me the link of your code.',
  dueOn: '2099-01-15',
  marks: 50,
  isOpen: true,
  ...changes,
});
const add = (changes, who) => send('post', '', who).send(form(changes));
const tasksOf = async () => (await call('get', `/student/learning/${course.id}`, student).expect(200)).body.course.tasks;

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
  teacher = await addUser(['instructor']);
  student = await addUser(['student']);
  course = await addCourse(teacher);
  await Enrollment.create({ user: student.user, course });
});

describe('writing an assignment', () => {
  test('saves it and shows it in the list', async () => {
    const { task } = (await add({ title: ' To-do   app ' }).expect(201)).body;
    const { id, updatedAt, ...rest } = task;
    assert.deepEqual(rest, { ...form(), course: { id: course.id, title: 'React' } });
    assert.ok(updatedAt);
    assert.deepEqual((await send('get', `/${id}`).expect(200)).body.task, task);
    const { body } = await send('get').expect(200);
    assert.deepEqual(body.tasks, [task]);
    assert.deepEqual(body.courses, [{ id: course.id, title: 'React' }]);
    assert.equal(body.rules.maxMarks, 1000);
  });

  test('refuses wrong values with a message for each field', async () => {
    for (const [changes, field] of [
      [{ title: 'ab' }, 'title'],
      [{ title: 'x'.repeat(101) }, 'title'],
      [{ instructions: 'Too short' }, 'instructions'],
      [{ instructions: 'x'.repeat(5001) }, 'instructions'],
      [{ instructions: { $gt: '' } }, 'instructions'],
      [{ dueOn: '' }, 'dueOn'],
      [{ dueOn: '2099-02-30' }, 'dueOn'],
      [{ dueOn: '2020-01-01' }, 'dueOn'],
      [{ marks: 0 }, 'marks'],
      [{ marks: 1001 }, 'marks'],
      [{ marks: 2.5 }, 'marks'],
      [{ marks: '50' }, 'marks'],
      [{ course: '' }, 'course'],
      [{ course: UNKNOWN_ID }, 'course'],
    ]) {
      const { status, body } = await add(changes);
      assert.equal(status, 400, JSON.stringify(changes));
      assert.deepEqual(Object.keys(body.fields), [field]);
    }
    await send('post').expect(400);
    await add({ dueOn: today() }).expect(201);
  });

  test('stops at 50 in one course', async () => {
    await Task.insertMany(Array.from({ length: 50 }, () => form()));
    await add().expect(409);
    await add({ course: (await addCourse(teacher)).id }).expect(201);
  });
});

describe('a saved assignment', () => {
  test('can be changed and deleted, but stays in its course', async () => {
    const { id } = (await add()).body.task;
    const other = await addCourse(teacher, { title: 'Node' });
    const { task } = (await send('put', `/${id}`).send(form({ course: other.id, title: 'Quiz app', marks: 20 })).expect(200)).body;
    assert.deepEqual([task.title, task.marks, task.course.title], ['Quiz app', 20, 'React']);
    await send('delete', `/${id}`).expect(200);
    await send('get', `/${id}`).expect(404);
    await send('put', `/${id}`).send(form()).expect(404);
  });

  test('can be changed after the due date, but not moved to another day that is over', async () => {
    const { id } = await Task.create(form({ dueOn: '2020-01-01' }));
    await send('put', `/${id}`).send(form({ dueOn: '2020-01-01', marks: 10 })).expect(200);
    await send('put', `/${id}`).send(form({ dueOn: '2020-01-02' })).expect(400);
  });

  test('is only for its own instructor', async () => {
    const { id } = (await add()).body.task;
    const stranger = await addUser(['instructor']);
    for (const [who, status] of [[stranger, 404], [student, 403], [null, 401]]) {
      await send('get', `/${id}`, who).expect(status);
      await send('put', `/${id}`, who).send(form()).expect(status);
      await send('delete', `/${id}`, who).expect(status);
    }
    assert.deepEqual((await send('get', '', stranger)).body.tasks, []);
    await add({}, stranger).expect(400);
    await send('get', '/x').expect(404);
  });

  test('goes away with its draft course', async () => {
    const draft = await addCourse(teacher, { status: 'draft' });
    await add({ course: draft.id }).expect(201);
    await call('delete', `/instructor/courses/${draft.id}`, teacher).expect(200);
    assert.equal(await Task.countDocuments(), 0);
  });
});

describe('students', () => {
  test('of the course read it, the next due date first', async () => {
    const { id } = (await add()).body.task;
    const { id: sooner } = (await add({ title: 'First steps', dueOn: '2098-01-01' })).body.task;
    assert.deepEqual(await tasksOf(), [
      { id: sooner, title: 'First steps', dueOn: '2098-01-01', marks: 50 },
      { id, title: 'To-do app', dueOn: '2099-01-15', marks: 50 },
    ]);
    const { isOpen, ...shown } = form();
    assert.deepEqual((await read(id).expect(200)).body.task, { id, ...shown, course: { id: course.id, title: 'React' } });
  });

  test('do not see a hidden one', async () => {
    const { id } = (await add({ isOpen: false })).body.task;
    assert.deepEqual(await tasksOf(), []);
    await read(id).expect(404);
  });

  test('who are not enrolled get nothing', async () => {
    const { id } = (await add()).body.task;
    const other = await addUser(['student']);
    for (const [who, status] of [[other, 404], [teacher, 403], [null, 401]]) await read(id, who).expect(status);
    await read('x').expect(404);
  });
});
