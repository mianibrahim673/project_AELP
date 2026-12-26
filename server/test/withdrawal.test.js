import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import InstructorBalance from '../src/models/InstructorBalance.js';
import Payment from '../src/models/Payment.js';
import User from '../src/models/User.js';
import Withdrawal from '../src/models/Withdrawal.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const MODELS = [User, Payment, Withdrawal, InstructorBalance];

let database;
let app;
let teacher;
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
const newId = () => {
  count += 1;
  return count.toString(16).padStart(32, '0');
};
const send = (method, url = '', cookie = teacher.cookie) => {
  const call = request(app)[method](`/api/instructor/earnings${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const take = (amount, changes, cookie) =>
  send('post', '/withdrawals', cookie).send({ amount, method: 'bank', lastDigits: '7781', requestId: newId(), ...changes });
const open = async (cookie) => (await send('get', '/withdrawals', cookie).expect(200)).body;
// The instructor gets the price without the fee.
const sell = (price, fee) =>
  Payment.create({
    student: new mongoose.Types.ObjectId(),
    instructor: teacher.user._id,
    course: new mongoose.Types.ObjectId(),
    courseTitle: 'React',
    price,
    fee,
  });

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

// Every test starts with Rs 9,000 to withdraw.
beforeEach(async () => {
  await Promise.all(MODELS.map((model) => model.deleteMany({})));
  teacher = await addUser(['instructor']);
  await sell(10000, 1000);
});

describe('withdrawing earnings', () => {
  test('takes the money from the available balance', async () => {
    const before = await open();
    assert.deepEqual([before.available, before.pending, before.withdrawals], [9000, 0, []]);
    assert.deepEqual(before.rules, { minAmount: 1000, minutes: 2 });

    const { body } = await take(2500, { method: 'mobile' }).expect(200);
    assert.deepEqual([body.available, body.pending], [6500, 2500]);
    const { id, createdAt, ...rest } = body.withdrawals[0];
    assert.ok(id && createdAt);
    assert.deepEqual(rest, { amount: 2500, method: 'mobile', lastDigits: '7781', status: 'pending' });

    const earnings = (await send('get')).body;
    assert.deepEqual([earnings.total, earnings.available, earnings.pending], [9000, 6500, 2500]);
    await sell(2000, 200);
    assert.equal((await open()).available, 8300);
  });

  test('is completed after some time', async () => {
    await take(2500).expect(200);
    await Withdrawal.updateMany({}, { completedAt: new Date(Date.now() - 1000) });
    const { available, pending, withdrawals } = await open();
    assert.deepEqual([available, pending, withdrawals[0].status], [6500, 0, 'completed']);
  });

  test('takes the money once for the same request, also at the same moment', async () => {
    const requestId = newId();
    const answers = await Promise.all(Array.from({ length: 8 }, () => take(2000, { requestId })));
    assert.deepEqual([...new Set(answers.map(({ status }) => status))], [200]);
    await take(2000, { requestId }).expect(200);
    assert.equal((await open()).available, 7000);
    assert.equal(await Withdrawal.countDocuments(), 1);
  });

  test('never takes more than the balance, also at the same moment', async () => {
    const answers = await Promise.all(Array.from({ length: 6 }, () => take(2000)));
    assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 200, 200, 200, 409, 409]);
    assert.equal((await open()).available, 1000);
    assert.equal((await take(1001)).body.code, 'LOW_BALANCE');
    await take(1000).expect(200);
    assert.equal((await open()).available, 0);
    assert.equal((await InstructorBalance.findOne()).withdrawn, 9000);
  });

  test('takes nothing when a later step fails', async (t) => {
    t.mock.method(Withdrawal, 'create', async () => {
      throw new Error('Test: the database stopped');
    });
    t.mock.method(console, 'error', () => {});
    assert.equal((await take(2000)).status, 500);
    assert.equal((await open()).available, 9000);
  });

  test('needs a right amount and only the last 4 digits', async () => {
    for (const amount of [undefined, 0, -2000, 999, 1500.5, '2000', { $gt: 0 }]) {
      assert.ok((await take(amount)).body.fields.amount);
    }
    for (const lastDigits of [undefined, '', '123', 'abcd', '1234567890123456', 1234]) {
      const { status, body } = await take(2000, { lastDigits });
      assert.deepEqual([status, body.fields?.lastDigits], [400, 'Enter only the last 4 digits']);
    }
    assert.ok((await take(2000, { method: 'cash' })).body.fields.method);
    assert.equal((await take(2000, { requestId: 'x' })).status, 400);
    assert.equal((await open()).available, 9000);
  });

  test('is private and only for instructors', async () => {
    await take(2000).expect(200);
    const other = await addUser(['instructor']);
    const { available, withdrawals } = await open(other.cookie);
    assert.deepEqual([available, withdrawals], [0, []]);
    assert.equal((await take(1000, {}, other.cookie)).status, 409);
    const student = await addUser(['student']);
    for (const [cookie, status] of [[student.cookie, 403], [null, 401]]) {
      assert.equal((await send('get', '/withdrawals', cookie)).status, status);
      assert.equal((await take(1000, {}, cookie)).status, status);
    }
  });
});
