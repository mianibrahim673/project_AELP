import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Payment from '../src/models/Payment.js';
import User from '../src/models/User.js';
import Withdrawal from '../src/models/Withdrawal.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';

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
const open = (query = '', cookie = teacher.cookie) => {
  const call = request(app).get(`/api/instructor/earnings/records${query}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const list = async (query, cookie) => (await open(query, cookie).expect(200)).body;
const titles = async (query) => (await list(query)).transactions.map(({ title, lastDigits }) => title ?? lastDigits);
const sell = (courseTitle, price, createdAt) =>
  Payment.create({
    student: new mongoose.Types.ObjectId(),
    instructor: teacher.user._id,
    course: new mongoose.Types.ObjectId(),
    courseTitle,
    price,
    fee: price / 10,
    createdAt,
  });
const take = (lastDigits, amount, createdAt, completedAt = createdAt) => {
  count += 1;
  const requestId = String(count);
  return Withdrawal.create({ instructor: teacher.user._id, amount, method: 'bank', lastDigits, requestId, createdAt, completedAt });
};

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

beforeEach(async () => {
  await Promise.all([User, Payment, Withdrawal].map((model) => model.deleteMany({})));
  teacher = await addUser(['instructor']);
});

describe('the payment history of an instructor', () => {
  test('has sales and withdrawals together, the newest first', async () => {
    assert.deepEqual(await list(), { transactions: [], total: 0, hasMore: false });
    await sell('React', 3500, new Date('2026-12-01T10:00:00Z'));
    await take('7781', 2000, new Date('2026-12-02T10:00:00Z'));
    await sell('Vue', 1000, new Date('2026-12-03T10:00:00Z'));
    await take('1234', 1000, new Date('2026-12-04T10:00:00Z'), new Date(Date.now() + 60_000));

    const { transactions, total } = await list();
    assert.equal(total, 4);
    const lines = transactions.map(({ id, createdAt, ...rest }) => {
      assert.ok(id && createdAt);
      return rest;
    });
    assert.deepEqual(lines, [
      { type: 'withdrawal', method: 'bank', lastDigits: '1234', amount: -1000, status: 'pending' },
      { type: 'sale', title: 'Vue', price: 1000, fee: 100, amount: 900, status: 'completed' },
      { type: 'withdrawal', method: 'bank', lastDigits: '7781', amount: -2000, status: 'completed' },
      { type: 'sale', title: 'React', price: 3500, fee: 350, amount: 3150, status: 'completed' },
    ]);
  });

  test('can be filtered by type and by days in Pakistan', async () => {
    // 19:00 in UTC is midnight in Pakistan.
    await sell('Before', 1000, new Date('2026-12-24T18:59:59Z'));
    await sell('Start', 1000, new Date('2026-12-24T19:00:00Z'));
    await take('0001', 1000, new Date('2026-12-25T18:59:59Z'));
    await take('0002', 1000, new Date('2026-12-25T19:00:00Z'));
    assert.deepEqual(await titles('?from=2026-12-25&to=2026-12-25'), ['0001', 'Start']);
    assert.deepEqual(await titles('?type=sale'), ['Start', 'Before']);
    assert.deepEqual(await titles('?type=withdrawal&from=2026-12-26'), ['0002']);
    assert.equal((await list('?type=withdrawal')).total, 2);
    assert.deepEqual(await titles('?type=x&from=2026-02-30&to[$gt]=1&page=0'), ['0002', '0001', 'Start', 'Before']);
  });

  test('comes in pages of 20', async () => {
    for (let index = 1; index <= 11; index += 1) {
      await sell(`Sale ${index}`, 1000, new Date(2026, 1, index, 10));
      await take(String(1000 + index), 1000, new Date(2026, 1, index, 12));
    }
    const [first, second] = [await list(), await list('?page=2')];
    assert.deepEqual([first.transactions.length, first.total, first.hasMore], [20, 22, true]);
    assert.deepEqual([second.transactions.length, second.hasMore], [2, false]);
    assert.equal(new Set([...first.transactions, ...second.transactions].map(({ id }) => id)).size, 22);
  });

  test('is private and only for instructors', async () => {
    await sell('React', 1000, new Date());
    await take('7781', 1000, new Date());
    const other = await addUser(['instructor']);
    for (const query of ['', '?type=sale', '?type=withdrawal']) assert.equal((await list(query, other.cookie)).total, 0);
    const student = await addUser(['student']);
    assert.equal((await open('', student.cookie)).status, 403);
    assert.equal((await open('', null)).status, 401);
  });
});
