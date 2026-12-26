import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Transaction from '../src/models/Transaction.js';
import User from '../src/models/User.js';
import Wallet from '../src/models/Wallet.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';

let database;
let app;
let student;
let count = 0;

async function addUser(roles) {
  count += 1;
  const user = await User.create({
    fullName: 'Ayesha Khan',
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
const send = (method, url, cookie = student.cookie) => {
  const call = request(app)[method](`/api/student/wallet${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const add = (amount, requestId = newId(), cookie) => send('post', '/deposits', cookie).send({ amount, requestId });
const wallet = async (cookie) => (await send('get', '', cookie).expect(200)).body;
const history = async (query = '') => (await send('get', `/transactions${query}`).expect(200)).body;
// Every rupee of the balance must be in the history.
async function checkBalance(expected) {
  const lines = await Transaction.find({ user: student.user._id });
  assert.equal((await wallet()).balance, expected);
  assert.equal(lines.reduce((sum, { amount }) => sum + amount, 0), expected);
}

before(async () => {
  process.env.JWT_SECRET = SECRET;
  // Database transactions only work in a replica set, as on Atlas. One member is enough here.
  database = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(database.getUri());
  await Promise.all([Wallet.init(), Transaction.init()]);
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

beforeEach(async () => {
  await Promise.all([User, Wallet, Transaction].map((model) => model.deleteMany({})));
  student = await addUser(['student']);
});

describe('the wallet of a student', () => {
  test('starts empty and shows the last four transactions', async () => {
    const { balance, recent, rules } = await wallet();
    assert.deepEqual([balance, recent], [0, []]);
    assert.deepEqual(rules, { minDeposit: 100, maxDeposit: 10000, maxBalance: 100000 });
    for (const amount of [100, 200, 300, 400, 500]) await add(amount).expect(200);
    const after = await wallet();
    assert.equal(after.balance, 1500);
    assert.deepEqual(after.recent.map(({ amount }) => amount), [500, 400, 300, 200]);
    assert.deepEqual(Object.keys(after.recent[0]), ['id', 'type', 'title', 'amount', 'course', 'createdAt']);
  });

  test('takes only whole rupees within the limits', async () => {
    for (const amount of [undefined, null, 0, -500, 99, 10001, 150.5, '500', { $gt: 0 }, Infinity]) {
      const { status, body } = await add(amount);
      assert.equal(status, 400);
      assert.match(body.fields.amount, /whole rupees from 100 to 10,000/);
    }
    for (const requestId of [undefined, 'x', { $ne: null }]) {
      assert.equal((await send('post', '/deposits').send({ amount: 500, requestId })).status, 400);
    }
    await checkBalance(0);
  });

  test('adds the money once for the same request, also at the same moment', async () => {
    const requestId = newId();
    const answers = await Promise.all(Array.from({ length: 8 }, () => add(500, requestId)));
    assert.deepEqual([...new Set(answers.map(({ status, body }) => `${status} ${body.balance}`))], ['200 500']);
    await add(500, requestId).expect(200);
    await checkBalance(500);
  });

  test('adds the money of every different request at the same moment', async () => {
    const answers = await Promise.all(Array.from({ length: 8 }, () => add(500)));
    assert.ok(answers.every(({ status }) => status === 200));
    await checkBalance(4000);
  });

  test('never holds more than the limit', async () => {
    await Wallet.create({ user: student.user._id, balance: 90000 });
    const answers = await Promise.all(Array.from({ length: 4 }, () => add(5000)));
    assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 200, 409, 409]);
    assert.equal((await wallet()).balance, 100000);
    assert.equal(await Transaction.countDocuments(), 2);
  });

  test('is private and only for students', async () => {
    await add(500);
    const other = await addUser(['student']);
    assert.equal((await wallet(other.cookie)).balance, 0);
    assert.equal((await send('get', '/transactions', other.cookie)).body.total, 0);
    const client = await addUser(['client']);
    for (const [cookie, status] of [[client.cookie, 403], [null, 401]]) {
      assert.equal((await send('get', '', cookie)).status, status);
      assert.equal((await send('get', '/transactions', cookie)).status, status);
      assert.equal((await add(500, newId(), cookie)).status, status);
    }
  });
});

describe('the transaction history', () => {
  const addLine = (amount, createdAt) =>
    Transaction.create({ user: student.user._id, type: 'deposit', title: 'Money', amount, requestId: newId(), createdAt });
  const amounts = async (query) => (await history(query)).transactions.map(({ amount }) => amount);

  test('can be filtered by days in Pakistan and by type', async () => {
    // 19:00 in UTC is midnight in Pakistan.
    await addLine(1, new Date('2026-12-24T18:59:59Z'));
    await addLine(2, new Date('2026-12-24T19:00:00Z'));
    await addLine(3, new Date('2026-12-25T18:59:59Z'));
    await addLine(4, new Date('2026-12-25T19:00:00Z'));
    assert.deepEqual(await amounts(), [4, 3, 2, 1]);
    assert.deepEqual(await amounts('?from=2026-12-25&to=2026-12-25'), [3, 2]);
    assert.deepEqual(await amounts('?from=2026-12-26'), [4]);
    assert.deepEqual(await amounts('?to=2026-12-24&type=deposit'), [1]);
    assert.deepEqual(await amounts('?from=2026-02-30&type=x&page=-1&to[$gt]=1'), [4, 3, 2, 1]);
  });

  test('comes in pages of 20', async () => {
    for (let index = 1; index <= 21; index += 1) await addLine(index, new Date(2026, 1, index));
    const first = await history();
    assert.deepEqual([first.transactions.length, first.total, first.hasMore], [20, 21, true]);
    const second = await history('?page=2');
    assert.deepEqual([second.transactions.map(({ amount }) => amount), second.hasMore], [[1], false]);
  });
});
