import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Course from '../src/models/Course.js';
import Quiz from '../src/models/Quiz.js';
import User from '../src/models/User.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const UNKNOWN_ID = 'a'.repeat(24);
const MODELS = [User, Course, Quiz];

let database;
let app;
let teacher;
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
const addCourse = ({ user }, title = 'React') =>
  Course.create({ title, instructor: user, category: UNKNOWN_ID, level: 'Beginner' });
const send = (method, url = '', who = teacher) => {
  const call = request(app)[method](`/api/instructor/quizzes${url}`);
  return who ? call.set('Cookie', who.cookie) : call;
};
const QUESTION = { text: 'Which hook adds state?', options: ['useEffect', 'useState', 'useMemo'], correct: 1 };
const form = (changes) => ({
  course: course.id,
  title: 'Core concepts',
  passPercent: 60,
  timeLimit: 10,
  isOpen: true,
  shuffle: true,
  showAnswers: false,
  questions: [QUESTION],
  ...changes,
});
const add = (changes, who) => send('post', '', who).send(form(changes));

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
  course = await addCourse(teacher);
});

describe('writing a quiz', () => {
  test('saves the questions and the settings', async () => {
    const { quiz } = (await add({ title: '  Core   concepts ' }).expect(201)).body;
    const { id, updatedAt, ...rest } = quiz;
    assert.deepEqual(rest, { ...form(), course: { id: course.id, title: 'React' } });
    assert.ok(updatedAt);
    assert.deepEqual((await send('get', `/${id}`).expect(200)).body.quiz, quiz);
    const { quizzes, courses, rules } = (await send('get').expect(200)).body;
    assert.deepEqual([quizzes[0].title, quizzes[0].questions], ['Core concepts', 1]);
    assert.deepEqual(courses, [{ id: course.id, title: 'React' }]);
    assert.equal(rules.maxQuestions, 30);
  });

  test('refuses wrong settings with a message for each field', async () => {
    for (const [changes, field] of [
      [{ title: 'ab' }, 'title'],
      [{ title: { $gt: '' } }, 'title'],
      [{ passPercent: 0 }, 'passPercent'],
      [{ passPercent: 101 }, 'passPercent'],
      [{ passPercent: '60' }, 'passPercent'],
      [{ timeLimit: 0 }, 'timeLimit'],
      [{ timeLimit: 181 }, 'timeLimit'],
      [{ timeLimit: 1.5 }, 'timeLimit'],
      [{ questions: [] }, 'questions'],
      [{ questions: 'all' }, 'questions'],
      [{ questions: Array(31).fill(QUESTION) }, 'questions'],
      [{ course: '' }, 'course'],
      [{ course: UNKNOWN_ID }, 'course'],
    ]) {
      const { status, body } = await add(changes);
      assert.equal(status, 400, JSON.stringify(changes));
      assert.deepEqual(Object.keys(body.fields), [field]);
    }
    assert.equal((await add({ timeLimit: null }).expect(201)).body.quiz.timeLimit, null);
  });

  test('refuses a question that is not complete, with its number', async () => {
    for (const [changes, message] of [
      [{ text: ' ' }, /Write the question/],
      [{ text: 'x'.repeat(301) }, /up to 300/],
      [{ options: ['a'], correct: 0 }, /at least 2/],
      [{ options: ['a', 'b', 'c', 'd', 'e', 'f'] }, /up to 5/],
      [{ options: ['a', ' '], correct: 0 }, /every option/],
      [{ options: ['a', { $gt: '' }], correct: 0 }, /every option/],
      [{ options: ['a', 'x'.repeat(121)], correct: 0 }, /up to 120/],
      [{ options: ['True', ' true '], correct: 0 }, /the same/],
      [{ correct: null }, /correct option/],
      [{ correct: 3 }, /correct option/],
      [{ correct: -1 }, /correct option/],
      [{ correct: '1' }, /correct option/],
    ]) {
      const { status, body } = await add({ questions: [QUESTION, { ...QUESTION, ...changes }] });
      assert.equal(status, 400, JSON.stringify(changes));
      assert.deepEqual(Object.keys(body.fields), ['question-1']);
      assert.match(body.fields['question-1'], message);
    }
    await add({ questions: [null] }).expect(400);
  });

  test('has room for the longest quiz in Urdu', async () => {
    const options = Array.from({ length: 5 }, (_, index) => `${index}${'ق'.repeat(119)}`);
    const questions = Array(30).fill({ text: 'ق'.repeat(300), options, correct: 4 });
    await add({ questions }).expect(201);
  });

  test('stops at 20 quizzes in one course', async () => {
    for (let index = 0; index < 20; index += 1) await add().expect(201);
    await add().expect(409);
    await add({ course: (await addCourse(teacher, 'Node')).id }).expect(201);
  });
});

describe('a saved quiz', () => {
  test('can be changed and deleted, but stays in its course', async () => {
    const { id } = (await add()).body.quiz;
    const other = await addCourse(teacher, 'Node');
    const changes = { course: other.id, title: 'Hooks', questions: [{ ...QUESTION, correct: 2 }, QUESTION], timeLimit: null };
    const { quiz } = (await send('put', `/${id}`).send(form(changes)).expect(200)).body;
    assert.deepEqual([quiz.title, quiz.course.title, quiz.timeLimit], ['Hooks', 'React', null]);
    assert.deepEqual(quiz.questions.map(({ correct }) => correct), [2, 1]);
    await send('put', `/${id}`).send(form({ title: '' })).expect(400);
    await send('delete', `/${id}`).expect(200);
    await send('get', `/${id}`).expect(404);
    await send('put', `/${id}`).send(form()).expect(404);
  });

  test('is only for its own instructor', async () => {
    const { id } = (await add()).body.quiz;
    const stranger = await addUser(['instructor']);
    const student = await addUser(['student']);
    for (const [who, status] of [[stranger, 404], [student, 403], [null, 401]]) {
      await send('get', `/${id}`, who).expect(status);
      await send('put', `/${id}`, who).send(form()).expect(status);
      await send('delete', `/${id}`, who).expect(status);
    }
    assert.deepEqual((await send('get', '', stranger)).body.quizzes, []);
    await add({}, stranger).expect(400);
    await send('get', '/x').expect(404);
    assert.equal(await Quiz.countDocuments(), 1);
  });

  test('goes away with its draft course', async () => {
    await add();
    await request(app).delete(`/api/instructor/courses/${course.id}`).set('Cookie', teacher.cookie).expect(200);
    assert.equal(await Quiz.countDocuments(), 0);
  });
});
