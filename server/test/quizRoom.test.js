import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';
import Quiz from '../src/models/Quiz.js';
import QuizAttempt from '../src/models/QuizAttempt.js';
import User from '../src/models/User.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const MODELS = [User, Course, Enrollment, Quiz, QuizAttempt];
const QUESTIONS = [
  { text: 'Which hook adds state?', options: ['useEffect', 'useState', 'useMemo'], correct: 1 },
  { text: 'What does a prop do?', options: ['Passes data', 'Saves data'], correct: 0 },
  { text: 'What is a key for?', options: ['Style', 'Speed', 'Tracking items'], correct: 2 },
];

let database;
let app;
let student;
let teacher;
let course;
let quiz;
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
const send = (method, url, who = student) => {
  const call = request(app)[method](`/api${url}`);
  return who ? call.set('Cookie', who.cookie) : call;
};
const openQuiz = (who) => send('get', `/student/quizzes/${quiz.id}`, who);
const start = (who) => send('post', `/student/quizzes/${quiz.id}/attempts`, who);
const begin = async (who) => (await start(who).expect(200)).body.attempt;
const save = (id, answers, who) => send('put', `/student/quiz-attempts/${id}`, who).send({ answers });
const submit = (id, answers, who) => send('post', `/student/quiz-attempts/${id}/submit`, who).send({ answers });
const result = (id, who) => send('get', `/student/quiz-attempts/${id}`, who);
const change = (changes) => Quiz.updateOne({ _id: quiz._id }, changes);
const endTime = (id) => QuizAttempt.updateOne({ _id: id }, { endsAt: new Date(Date.now() - 1000) });
async function take(answers, who) {
  const { id } = await begin(who);
  await submit(id, answers, who).expect(200);
  return id;
}
const quizzesOf = async (who) => (await send('get', `/student/learning/${course.id}`, who).expect(200)).body.course.quizzes;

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

// Every test starts with an enrolled student and an open quiz of 3 questions and 10 minutes.
beforeEach(async () => {
  await Promise.all(MODELS.map((model) => model.deleteMany({})));
  student = await addUser(['student']);
  teacher = await addUser(['instructor'], 'Bilal Ahmed');
  course = await Course.create({
    ...{ title: 'React', instructor: teacher.user, category: new mongoose.Types.ObjectId() },
    ...{ level: 'Beginner', price: 0, status: 'published' },
  });
  await Enrollment.create({ user: student.user, course });
  quiz = await Quiz.create({
    ...{ course, title: 'Core concepts', questions: QUESTIONS, passPercent: 60, timeLimit: 10, isOpen: true },
  });
});

describe('taking a quiz', () => {
  test('never shows a correct answer before submitting', async () => {
    const before = await openQuiz().expect(200);
    assert.deepEqual([before.body.quiz.questions, before.body.quiz.canStart, before.body.attempt], [3, true, null]);
    assert.doesNotMatch(before.text, /useState/);

    const started = await start().expect(200);
    const { attempt } = started.body;
    assert.deepEqual(attempt.questions, QUESTIONS.map(({ text, options }) => ({ text, options })));
    assert.deepEqual(attempt.answers, [null, null, null]);
    assert.equal(Math.round((Date.parse(attempt.endsAt) - Date.parse(attempt.now)) / 60_000), 10);
    const saved = await save(attempt.id, [0, null, null]).expect(200);
    const early = await result(attempt.id).expect(409);
    const course = await send('get', `/student/learning/${quiz.course}`);
    for (const { text } of [started, await openQuiz(), saved, early, course]) assert.doesNotMatch(text, /correct|isRight/);
  });

  test('marks the answers on the server', async () => {
    const id = await take([1, 1, 2]);
    const { body } = await result(id).expect(200);
    const { score, total, needed, passed } = body.result;
    assert.deepEqual({ score, total, needed, passed }, { score: 2, total: 3, needed: 2, passed: true });
    assert.deepEqual(body.review[0], { text: 'Which hook adds state?', answer: 'useState', correct: 'useState', isRight: true });
    assert.deepEqual(body.review[1], { text: 'What does a prop do?', answer: 'Saves data', correct: 'Passes data', isRight: false });

    const { body: second } = await result(await take([1, null, null]));
    assert.deepEqual([second.result.score, second.result.passed, second.review[1].answer], [1, false, null]);
    assert.deepEqual((await openQuiz()).body.results.map(({ score: one }) => one), [1, 2]);
  });

  test('keeps the answers when the page is closed', async () => {
    const { id } = await begin();
    await save(id, [1, null, 2]).expect(200);
    const { attempt } = (await openQuiz()).body;
    assert.deepEqual([attempt.id, attempt.answers], [id, [1, null, 2]]);
    assert.equal((await begin()).id, id);
  });

  test('refuses answers that do not fit the questions', async () => {
    const { id } = await begin();
    for (const answers of [undefined, 'all', [1], [1, 0, 2, 0], [3, 0, 2], [1, 2, 2], [-1, 0, 2], ['1', 0, 2], [1.5, 0, 2], [{ $gt: 0 }, 0, 2]]) {
      await save(id, answers).expect(400);
      await submit(id, answers).expect(400);
    }
    assert.deepEqual((await openQuiz()).body.attempt.answers, [null, null, null]);
  });

  test('starts once after a double click, and has 20 tries', async () => {
    const answers = await Promise.all(Array.from({ length: 6 }, () => start()));
    assert.deepEqual(answers.map(({ status }) => status), Array(6).fill(200));
    assert.equal(new Set(answers.map(({ body }) => body.attempt.id)).size, 1);
    await submit(answers[0].body.attempt.id, [1, 0, 2]).expect(200);
    for (let index = 1; index < 20; index += 1) await take([1, 0, 2]);
    assert.equal((await openQuiz()).body.quiz.canStart, false);
    await start().expect(409);
  });

  test('can have another order for each student', async () => {
    const many = Array.from({ length: 30 }, (_, index) => ({ text: `Question ${index}`, options: ['a', 'b'], correct: index % 2 }));
    await change({ questions: many, shuffle: true });
    const { id, questions } = await begin();
    const texts = questions.map(({ text }) => text);
    assert.notDeepEqual(texts, many.map(({ text }) => text));
    assert.deepEqual([...texts].sort(), many.map(({ text }) => text).sort());
    await submit(id, texts.map((text) => Number(text.split(' ')[1]) % 2)).expect(200);
    assert.equal((await result(id)).body.result.score, 30);
  });
});

describe('the time limit', () => {
  test('ends the quiz with the answers that were saved in time', async () => {
    const { id } = await begin();
    await save(id, [1, null, null]).expect(200);
    await endTime(id);
    assert.equal((await save(id, [1, 0, 2]).expect(409)).body.code, 'QUIZ_FINISHED');
    await submit(id, [1, 0, 2]).expect(200);
    const { score, passed } = (await result(id).expect(200)).body.result;
    assert.deepEqual([score, passed], [1, false]);
  });

  test('also ends a quiz that nobody submits, and a new try gets new time', async () => {
    const { id } = await begin();
    await endTime(id);
    const { attempt, results } = (await openQuiz()).body;
    assert.deepEqual([attempt, results.length, results[0].score], [null, 1, 0]);
    const next = await begin();
    assert.notEqual(next.id, id);
    assert.ok(Date.parse(next.endsAt) > Date.now());
  });

  test('is optional', async () => {
    await change({ timeLimit: null });
    const { id, endsAt } = await begin();
    assert.equal(endsAt, null);
    await submit(id, [1, 0, 2]).expect(200);
    assert.equal((await result(id)).body.result.score, 3);
  });
});

describe('a finished quiz', () => {
  test('cannot be changed or submitted again', async () => {
    const id = await take([1, null, null]);
    await save(id, [1, 0, 2]).expect(409);
    await submit(id, [1, 0, 2]).expect(200);
    assert.equal((await result(id)).body.result.score, 1);
  });

  test('keeps its result when the instructor changes the quiz', async () => {
    const id = await take([1, 0, 2]);
    const { id: running } = await begin();
    const body = { title: 'New', passPercent: 100, timeLimit: null, isOpen: true, showAnswers: true };
    const questions = [{ text: 'Another?', options: ['Yes', 'No'], correct: 1 }];
    await send('put', `/instructor/quizzes/${quiz.id}`, teacher).send({ ...body, questions }).expect(200);
    const old = (await result(id)).body;
    assert.deepEqual([old.result.score, old.result.total, old.result.needed, old.review[2].correct], [3, 3, 2, 'Tracking items']);
    await submit(running, [1, 0, null]).expect(200);
    assert.equal((await result(running)).body.result.total, 3);
    assert.equal((await begin()).questions.length, 1);
  });

  test('shows the answers only when the instructor wants it', async () => {
    const id = await take([0, 0, 2]);
    await change({ showAnswers: false });
    const { body, text } = await result(id).expect(200);
    assert.deepEqual([body.review, body.result.score], [null, 2]);
    assert.doesNotMatch(text, /useState/);
  });

  test('stops the instructor from deleting the quiz', async () => {
    const id = await take([1, 0, 2]);
    await send('delete', `/instructor/quizzes/${quiz.id}`, teacher).expect(409);
    await result(id).expect(200);
  });
});

describe('the quizzes of a course', () => {
  test('are the open ones and the ones that the student has taken', async () => {
    const closed = await Quiz.create({ course, title: 'Later', questions: QUESTIONS, passPercent: 60 });
    const line = { id: quiz.id, title: 'Core concepts', questions: 3, timeLimit: 10, isOpen: true };
    assert.deepEqual(await quizzesOf(), [{ ...line, isRunning: false, best: null }]);
    await send('get', `/student/quizzes/${closed.id}`).expect(404);
    await send('post', `/student/quizzes/${closed.id}/attempts`).expect(409);

    await take([1, 0, 2]);
    await take([1, null, null]);
    await begin();
    await change({ isOpen: false });
    const best = { score: 3, total: 3, passed: true };
    assert.deepEqual(await quizzesOf(), [{ ...line, isOpen: false, isRunning: true, best }]);
  });

  test('that are closed let a student finish, but not start again', async () => {
    const { id } = await begin();
    await change({ isOpen: false });
    await save(id, [1, 0, null]).expect(200);
    await submit(id, [1, 0, 2]).expect(200);
    assert.equal((await openQuiz().expect(200)).body.quiz.canStart, false);
    await start().expect(409);
  });

  test('are only for enrolled students, and an attempt only for its own student', async () => {
    const id = await take([1, 0, 2]);
    const { id: running } = await begin();
    const other = await addUser(['student'], 'Hina Shah');
    for (const [who, status] of [[other, 404], [teacher, 403], [null, 401]]) {
      await openQuiz(who).expect(status);
      await start(who).expect(status);
    }
    await Enrollment.create({ user: other.user, course });
    await save(running, [1, 0, 2], other).expect(404);
    await submit(running, [1, 0, 2], other).expect(404);
    await result(id, other).expect(404);
    await result('x').expect(404);

    await Enrollment.deleteOne({ user: student.user._id });
    await openQuiz().expect(404);
    await save(running, [1, 0, 2]).expect(404);
    await result(id).expect(404);
  });

  test('give the instructor the average of the best results', async () => {
    const other = await addUser(['student'], 'Hina Shah');
    await Enrollment.create({ user: other.user, course });
    await take([1, null, null]);
    await take([1, 0, null]);
    quiz = await Quiz.create({ course, title: 'Second', questions: QUESTIONS, passPercent: 60, isOpen: true });
    await take([1, 0, 2]);
    await begin();
    const { students } = (await send('get', `/instructor/courses/${course.id}/students`, teacher).expect(200)).body;
    // 67% and 100%. The running attempt does not count.
    assert.deepEqual(students.map(({ name, quizAverage }) => [name, quizAverage]), [['Ayesha Khan', 83], ['Hina Shah', null]]);
  });
});
