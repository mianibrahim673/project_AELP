import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';
import InstructorBalance from '../src/models/InstructorBalance.js';
import LiveClass from '../src/models/LiveClass.js';
import Notification from '../src/models/Notification.js';
import QuizAttempt from '../src/models/QuizAttempt.js';
import Payment from '../src/models/Payment.js';
import Refund from '../src/models/Refund.js';
import Transaction from '../src/models/Transaction.js';
import Activity from '../src/models/Activity.js';
import Staff from '../src/models/Staff.js';
import User from '../src/models/User.js';
import Wallet from '../src/models/Wallet.js';
import Withdrawal from '../src/models/Withdrawal.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const UNKNOWN_ID = 'a'.repeat(24);
const DAY = 24 * 60 * 60 * 1000;
const REASON = 'Most lessons play without a problem.';
const MODELS = [
  ...[QuizAttempt, User, Course, Enrollment, InstructorBalance, LiveClass, Notification],
  ...[Activity, Staff, Payment, Refund, Transaction, Wallet, Withdrawal],
];

let database;
let app;
let student;
let teacher;
let admin;
let course;
let count = 0;

async function addStaff(role, fullName = 'Sara Malik') {
  count += 1;
  const staff = await Staff.create({ fullName, email: `staff${count}@example.com`, role, status: 'active' });
  const token = jwt.sign({ version: 0 }, SECRET, { subject: staff.id, audience: 'staff', expiresIn: 60 });
  return { staff, cookie: `staff_session=${token}` };
}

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
const send = (method, url, who = student) => {
  const call = request(app)[method](`/api${url}`);
  return who ? call.set('Cookie', who.cookie) : call;
};
const path = () => `/student/courses/${course.id}/refund`;
const buy = (who = student) => send('post', `/student/courses/${course.id}/buy`, who).send({ price: 2000 }).expect(200);
const ask = (body = { reason: 'videos', details: 'Lesson 3 stops.' }, who = student) => send('post', path(), who).send(body);
const requestId = async (who = student) => (await Refund.findOne({ student: who.user._id })).id;
const approve = async (who = admin, id = undefined) => send('post', `/admin/refunds/${id ?? (await requestId())}/approve`, who);
const refuse = async (reason = REASON, who = admin) =>
  send('post', `/admin/refunds/${await requestId()}/refuse`, who).send({ reason });
const balanceOf = async ({ user }) => (await Wallet.findOne({ user: user._id })).balance;
const setBalance = ({ user }, balance) => Wallet.updateOne({ user: user._id }, { balance }, { upsert: true });
const finish = (lessons, { user } = student) =>
  Enrollment.updateOne({ user: user._id }, { done: course.lessons.slice(0, lessons).map(({ _id }) => _id) });
const paidBefore = (time) =>
  Payment.collection.updateOne({ student: student.user._id }, { $set: { createdAt: new Date(Date.now() - time) } });
const earnings = async () => (await send('get', '/instructor/earnings', teacher)).body;
const withdraw = (amount, digit) =>
  send('post', '/instructor/earnings/withdrawals', teacher).send({
    ...{ amount, method: 'bank', lastDigits: '1234' },
    requestId: digit.repeat(32),
  });

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(database.getUri());
  await Promise.all(MODELS.map((model) => model.init()));
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

// Every test starts with a student who has just paid Rs 2,000 of Rs 5,000. The fee is Rs 200.
beforeEach(async () => {
  await Promise.all(MODELS.map((model) => model.deleteMany({})));
  student = await addUser(['student'], 'Ayesha Khan');
  teacher = await addUser(['instructor'], 'Bilal Ahmed');
  admin = await addStaff('finance');
  const section = new mongoose.Types.ObjectId();
  course = await Course.create({
    title: 'React',
    instructor: teacher.user,
    category: UNKNOWN_ID,
    level: 'Beginner',
    price: 2000,
    status: 'published',
    sections: [{ _id: section, title: 'Start' }],
    lessons: Array.from({ length: 10 }, (_, index) => ({ title: `Lesson ${index}`, section })),
  });
  await setBalance(student, 5000);
  await buy();
});

describe('asking for a refund', () => {
  test('is saved for an admin, and nothing else changes', async () => {
    const before = (await send('get', path()).expect(200)).body;
    assert.deepEqual(before.checks, { isInTime: true, isFewLessons: true, isFirst: true });
    assert.deepEqual([before.refund, before.lessons, before.payment.price], [null, { done: 0, total: 10 }, 2000]);
    const { refund } = (await ask().expect(200)).body;
    assert.deepEqual([refund.status, refund.reason, refund.details, refund.price], ['pending', 'videos', 'Lesson 3 stops.', 2000]);
    assert.equal(await balanceOf(student), 3000);
    await send('get', `/student/learning/${course.id}`).expect(200);
    const { refunds, refundRules } = (await send('get', '/student/wallet')).body;
    assert.deepEqual(refunds.map(({ courseTitle, status }) => [courseTitle, status]), [['React', 'pending']]);
    assert.deepEqual(refundRules, { withinDays: 7, belowPercent: 30 });
  });

  test('needs a reason', async () => {
    for (const reason of ['', 'because', undefined, { $gt: '' }]) {
      assert.ok((await ask({ reason }).expect(400)).body.fields.reason);
    }
    assert.ok((await ask({ reason: 'other', details: 'x'.repeat(1001) }).expect(400)).body.fields.details);
    await ask({ reason: 'other' }).expect(200);
  });

  test('is possible for 7 days', async () => {
    await paidBefore(7 * DAY + 1000);
    assert.equal((await send('get', path())).body.checks.isInTime, false);
    await ask().expect(409);
    await paidBefore(7 * DAY - 60_000);
    await ask().expect(200);
  });

  test('is possible with less than 30% of the lessons', async () => {
    await finish(3);
    assert.equal((await send('get', path())).body.checks.isFewLessons, false);
    await ask().expect(409);
    await finish(2);
    await ask().expect(200);
  });

  test('is saved once, also with many clicks', async () => {
    const answers = await Promise.all(Array.from({ length: 5 }, () => ask()));
    assert.deepEqual(answers.map(({ status }) => status), [200, 200, 200, 200, 200]);
    assert.equal(await Refund.countDocuments(), 1);
  });

  test('is only for the own payment', async () => {
    const other = await addUser(['student'], 'Omar');
    await send('get', path(), other).expect(404);
    await ask(undefined, other).expect(404);
    // A free course has no payment either.
    await Enrollment.create({ user: other.user, course });
    await ask(undefined, other).expect(404);
    await ask(undefined, teacher).expect(403);
    await ask(undefined, null).expect(401);
  });
});

describe('an approved refund', () => {
  beforeEach(() => ask().expect(200));

  test('gives the money back and closes the course', async () => {
    const startsAt = new Date(Date.now() + DAY);
    const liveClass = await LiveClass.create({
      ...{ course, instructor: teacher.user, title: 'Hooks', startsAt, endsAt: new Date(+startsAt + 3_600_000) },
      meetingUrl: 'https://meet.example.com/abc',
    });
    await Notification.create({ user: student.user, liveClass, startsAt });
    const questions = [{ text: 'Why?', options: ['a', 'b'], correct: 0 }];
    await QuizAttempt.create({ quiz: course._id, course, student: student.user, questions, passPercent: 60, answers: [0] });
    assert.equal((await earnings()).available, 1800);

    assert.equal((await approve()).status, 200);
    assert.equal(await balanceOf(student), 5000);
    const { available, total, sales } = await earnings();
    assert.deepEqual([available, total, sales], [0, 0, 0]);
    await send('get', `/student/learning/${course.id}`).expect(404);
    assert.equal(await Notification.countDocuments(), 0);
    assert.equal(await QuizAttempt.countDocuments(), 0);

    const { recent, refunds } = (await send('get', '/student/wallet')).body;
    assert.deepEqual(recent.map(({ type, amount }) => [type, amount]), [['refund', 2000], ['course', -2000]]);
    assert.equal(refunds[0].status, 'approved');
    const { receipt } = (await send('get', `/student/courses/${course.id}/receipt`).expect(200)).body;
    assert.equal(receipt.price, 2000);
    assert.ok(receipt.refundedAt);
  });

  test('is in the history of the instructor', async () => {
    await approve();
    const history = async (query = '') => (await send('get', `/instructor/earnings/records${query}`, teacher)).body;
    const { transactions, total } = await history();
    assert.equal(total, 2);
    assert.deepEqual(
      transactions.map(({ type, title, price, fee, amount, status }) => [type, title, price, fee, amount, status]),
      [
        ['refund', 'React', -2000, -200, -1800, 'completed'],
        ['sale', 'React', 2000, 200, 1800, 'completed'],
      ],
    );
    assert.equal(new Set(transactions.map(({ id }) => id)).size, 2);
    assert.equal((await history('?type=refund')).total, 1);
    assert.equal((await history('?type=sale')).total, 1);
    assert.equal((await history('?type=withdrawal')).total, 0);
    assert.equal((await history('?to=2020-01-01')).total, 0);
    assert.equal((await history('?from=2020-01-01&type=refund')).total, 1);
  });

  test('happens once, also when two admins click', async () => {
    const other = await addStaff('finance', 'Hina');
    const id = await requestId();
    const answers = await Promise.all([approve(admin, id), approve(other, id), approve(admin, id), refuse()]);
    assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 409, 409, 409]);
    const { status } = await Refund.findOne();
    assert.equal(await balanceOf(student), status === 'approved' ? 5000 : 3000);
    assert.equal(await Payment.countDocuments(), status === 'approved' ? 0 : 1);
  });

  test('is not lost in a full wallet', async () => {
    await setBalance(student, 100_000);
    await approve();
    assert.equal(await balanceOf(student), 102_000);
    await send('post', '/student/wallet/deposits').send({ amount: 100, requestId: 'a'.repeat(32) }).expect(409);
  });

  test('can make the balance of the instructor negative', async () => {
    await withdraw(1800, 'a').expect(200);
    await approve();
    assert.equal((await earnings()).available, -1800);
    await withdraw(1000, 'b').expect(409);
    // Two more sales cover it.
    for (const name of ['Omar', 'Hina']) {
      const buyer = await addUser(['student'], name);
      await setBalance(buyer, 2000);
      await buy(buyer);
    }
    assert.equal((await earnings()).available, 1800);
    await withdraw(1000, 'c').expect(200);
  });

  test('lets the student buy the course again, but not get it back again', async () => {
    await approve();
    await buy();
    assert.equal(await balanceOf(student), 3000);
    await send('get', `/student/learning/${course.id}`).expect(200);
    const { refund, checks } = (await send('get', path())).body;
    assert.deepEqual([refund, checks.isFirst], [null, false]);
    await ask().expect(409);
    assert.equal(await Refund.countDocuments(), 1);
    const { recent } = (await send('get', '/student/wallet')).body;
    assert.deepEqual(recent.map(({ type }) => type), ['course', 'refund', 'course']);
    assert.equal((await send('get', `/student/courses/${course.id}/receipt`)).body.receipt.refundedAt, null);
  });
});

describe('the admin', () => {
  beforeEach(() => ask().expect(200));

  test('sees the request with the numbers that matter', async () => {
    const { waiting, decided } = (await send('get', '/admin/refunds', admin).expect(200)).body;
    assert.deepEqual([waiting.map((one) => [one.student, one.instructor, one.price]), decided], [
      [['Ayesha Khan', 'Bilal Ahmed', 2000]],
      [],
    ]);
    // The student goes on learning.
    await finish(5);
    const { refund } = (await send('get', `/admin/refunds/${waiting[0].id}`, admin).expect(200)).body;
    assert.deepEqual([refund.fromInstructor, refund.fromFee], [1800, 200]);
    assert.deepEqual(refund.lessonsThen, { done: 0, total: 10 });
    assert.deepEqual(refund.lessonsNow, { done: 5, total: 10, isFew: false });
    assert.doesNotMatch(JSON.stringify([waiting, refund]), /@/);
  });

  test('refuses with a reason, and nothing changes', async () => {
    assert.ok((await refuse('no')).body.fields.reason);
    assert.equal((await refuse()).status, 200);
    const { refund } = (await send('get', path())).body;
    assert.deepEqual([refund.status, refund.answer], ['refused', REASON]);
    assert.equal(await balanceOf(student), 3000);
    await send('get', `/student/learning/${course.id}`).expect(200);
    // The decision is final.
    assert.equal((await approve()).status, 409);
    assert.equal((await ask()).body.refund.status, 'refused');
    const { waiting, decided } = (await send('get', '/admin/refunds', admin)).body;
    assert.deepEqual([waiting.length, decided[0].status], [0, 'refused']);
    const seen = (await send('get', `/admin/refunds/${decided[0].id}`, admin)).body.refund;
    assert.deepEqual([seen.decidedBy, seen.lessonsNow], ['Sara Malik', null]);
  });

  test('cannot decide about their own money', async () => {
    // The website never allows the same email twice, so the test writes it itself.
    for (const { user } of [student, teacher]) {
      await Staff.updateOne({ _id: admin.staff._id }, { email: user.email });
      assert.equal((await approve()).status, 403);
      assert.equal((await refuse()).status, 403);
      assert.equal((await send('get', `/admin/refunds/${await requestId()}`, admin)).body.refund.isOwn, true);
    }
  });

  test('still sees who decided before there were staff accounts', async () => {
    const old = await addUser(['student', 'admin'], 'Old Admin');
    const id = await requestId();
    await Refund.updateOne({ _id: id }, { status: 'refused', answer: REASON, decidedBy: old.user._id, decidedAt: new Date() });
    const read = async () => (await send('get', `/admin/refunds/${id}`, admin).expect(200)).body.refund;
    assert.equal((await read()).decidedBy, 'Old Admin');
    await User.deleteOne({ _id: old.user._id });
    assert.equal((await read()).decidedBy, null);
  });

  test('is the only one who decides', async () => {
    const id = await requestId();
    for (const [who, status] of [[student, 401], [teacher, 401], [await addStaff('moderator'), 403], [null, 401]]) {
      await send('get', '/admin/refunds', who).expect(status);
      await send('get', `/admin/refunds/${id}`, who).expect(status);
      await send('post', `/admin/refunds/${id}/approve`, who).expect(status);
      await send('post', `/admin/refunds/${id}/refuse`, who).send({ reason: REASON }).expect(status);
    }
    for (const wrong of ['x', UNKNOWN_ID]) assert.equal((await approve(admin, wrong)).status, 404);
  });
});
