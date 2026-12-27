import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';
import Payment from '../src/models/Payment.js';
import Transaction from '../src/models/Transaction.js';
import User from '../src/models/User.js';
import Wallet from '../src/models/Wallet.js';
import WishlistItem from '../src/models/WishlistItem.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const MODELS = [User, Course, Enrollment, Payment, Transaction, Wallet, WishlistItem];

let database;
let app;
let student;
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
const addCourse = (changes) =>
  Course.create({
    title: 'React',
    instructor: teacher.user._id,
    category: new mongoose.Types.ObjectId(),
    level: 'Beginner',
    price: 3505,
    status: 'published',
    ...changes,
  });
const send = (method, url, cookie = student.cookie) => {
  const call = request(app)[method](`/api/student${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const buy = ({ id, price } = course, cookie) => send('post', `/courses/${id}/buy`, cookie).send({ price });
const receipt = (id = course.id, cookie) => send('get', `/courses/${id}/receipt`, cookie);
const learn = () => send('get', `/learning/${course.id}`);
const setBalance = (balance, { user } = student) =>
  Wallet.updateOne({ user: user._id }, { balance }, { upsert: true });
const balance = async () => (await send('get', '/wallet')).body.balance;
const change = (changes) => Course.updateOne({ _id: course._id }, changes);
// How many payments, lines in the history and enrollments there are.
const counts = () => Promise.all([Payment, Transaction, Enrollment].map((model) => model.countDocuments()));

before(async () => {
  process.env.JWT_SECRET = SECRET;
  // Database transactions only work in a replica set, as on Atlas.
  database = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(database.getUri());
  await Promise.all(MODELS.map((model) => model.init()));
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

// Every test starts with Rs 5,000 and a course for Rs 3,505.
beforeEach(async () => {
  await Promise.all(MODELS.map((model) => model.deleteMany({})));
  student = await addUser(['student'], 'Ayesha Khan');
  teacher = await addUser(['instructor', 'student'], 'Bilal Ahmed');
  course = await addCourse();
  await setBalance(5000);
});

describe('buying a course', () => {
  test('takes the price, opens the course and gives a receipt', async () => {
    await WishlistItem.create({ user: student.user._id, course: course._id });
    assert.equal((await learn()).status, 404);
    assert.equal((await receipt()).status, 404);

    assert.deepEqual((await buy().expect(200)).body, { paid: true });
    assert.equal(await balance(), 1495);
    await learn().expect(200);
    assert.deepEqual((await send('get', `/courses/${course.id}/state`)).body, { enrolled: true, inWishlist: false });

    const { id, paidAt, ...rest } = (await receipt().expect(200)).body.receipt;
    assert.deepEqual(rest, {
      refundedAt: null,
      paidBy: 'Ayesha Khan',
      paidTo: 'Bilal Ahmed',
      courseTitle: 'React',
      price: 3505,
    });
    assert.ok(id && paidAt);
    const [line] = (await send('get', '/wallet/transactions?type=course')).body.transactions;
    assert.deepEqual([line.type, line.title, line.amount, line.course], ['course', 'React', -3505, course.id]);

    // 10% is 350.5, so the fee is Rs 351.
    const payment = await Payment.findOne();
    assert.equal(payment.fee, 351);
    assert.ok(payment.instructor.equals(teacher.user._id));
  });

  test('is paid once, also after many clicks at the same moment', async () => {
    await setBalance(50000);
    const answers = await Promise.all(Array.from({ length: 8 }, () => buy()));
    assert.deepEqual([...new Set(answers.map(({ status, body }) => `${status} ${body.paid}`))], ['200 true']);
    await buy().expect(200);
    assert.equal(await balance(), 46495);
    assert.deepEqual(await counts(), [1, 1, 1]);
  });

  test('never spends more than the wallet has, also for two courses at once', async () => {
    const other = await addCourse({ title: 'Vue' });
    const answers = await Promise.all([buy(), buy(other)]);
    assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 409]);
    assert.equal(answers.find(({ status }) => status === 409).body.code, 'LOW_BALANCE');
    assert.equal(await balance(), 1495);
    assert.deepEqual(await counts(), [1, 1, 1]);
  });

  test('changes nothing when the money is not enough', async () => {
    await setBalance(3504);
    assert.equal((await buy()).status, 409);
    await Wallet.deleteMany({});
    assert.equal((await buy()).status, 409);
    assert.deepEqual(await counts(), [0, 0, 0]);
    assert.equal((await learn()).status, 404);
  });

  test('takes nothing when a later step fails', async (t) => {
    t.mock.method(Transaction, 'create', async () => {
      throw new Error('Test: the database stopped');
    });
    t.mock.method(console, 'error', () => {});
    assert.equal((await buy()).status, 500);
    assert.equal(await balance(), 5000);
    assert.deepEqual(await counts(), [0, 0, 0]);
  });

  test('is refused for another price than the student saw', async () => {
    for (const price of [100, '3505', null, undefined, { $gt: 0 }]) {
      const { status, body } = await buy({ id: course.id, price });
      assert.deepEqual([status, body.code], [409, 'PRICE_CHANGED']);
    }
    await change({ price: 0 });
    assert.equal((await buy({ id: course.id, price: 0 })).status, 409);
    assert.equal(await balance(), 5000);
  });

  test('is refused for a hidden or own course', async () => {
    await setBalance(5000, teacher);
    assert.equal((await buy(course, teacher.cookie)).status, 409);
    for (const changes of [{ status: 'draft' }, { status: 'review' }, { status: 'unpublished' }, { publishOn: '2099-01-01' }]) {
      await change({ status: 'published', publishOn: null, ...changes });
      assert.equal((await buy()).status, 404);
    }
    for (const id of ['a'.repeat(24), 'x']) assert.equal((await buy({ id, price: 100 })).status, 404);
    assert.deepEqual(await counts(), [0, 0, 0]);
  });

  test('costs nothing for a student who is enrolled already', async () => {
    await Enrollment.create({ user: student.user._id, course: course._id });
    assert.deepEqual((await buy().expect(200)).body, { paid: false });
    assert.equal(await balance(), 5000);
  });

  test('is only for students, and a receipt only for its owner', async () => {
    await buy().expect(200);
    const other = await addUser(['student'], 'Sara Ali');
    assert.equal((await receipt(course.id, other.cookie)).status, 404);
    assert.equal((await receipt('x')).status, 404);
    const client = await addUser(['client'], 'Omar Raza');
    for (const [cookie, status] of [[client.cookie, 403], [null, 401]]) {
      assert.equal((await buy(course, cookie)).status, status);
      assert.equal((await receipt(course.id, cookie)).status, status);
    }
  });

  test('keeps the old price on the receipt and the access after changes', async () => {
    await buy().expect(200);
    await change({ price: 9000, title: 'React 2', status: 'unpublished' });
    const { price, courseTitle } = (await receipt()).body.receipt;
    assert.deepEqual([price, courseTitle], [3505, 'React']);
    await learn().expect(200);
  });
});
