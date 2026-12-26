import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Payment from '../src/models/Payment.js';
import User from '../src/models/User.js';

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
  return { user, cookie: `session=${jwt.sign({}, SECRET, { subject: user.id, expiresIn: 3600 })}` };
}
const open = (cookie = teacher.cookie) => {
  const call = request(app).get('/api/instructor/earnings');
  return cookie ? call.set('Cookie', cookie) : call;
};
const react = new mongoose.Types.ObjectId();
const vue = new mongoose.Types.ObjectId();
const sell = (course, courseTitle, price, fee, createdAt = new Date(), { user } = teacher) =>
  Payment.create({ student: new mongoose.Types.ObjectId(), instructor: user._id, course, courseTitle, price, fee, createdAt });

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
  await Promise.all([User.deleteMany({}), Payment.deleteMany({})]);
  teacher = await addUser(['instructor']);
});

describe('the earnings of an instructor', () => {
  test('start with nothing', async () => {
    const { total, sales, months, courses, feePercent } = (await open().expect(200)).body;
    assert.deepEqual([total, sales, courses, feePercent], [0, 0, [], 10]);
    assert.deepEqual(months.map(({ earned }) => earned), [0, 0, 0, 0, 0, 0]);
  });

  test('are the price without the fee, for each course', async () => {
    await sell(react, 'React', 1000, 100, new Date(Date.now() - 1000));
    await sell(react, 'React 2', 2000, 200);
    await sell(vue, 'Vue', 5005, 501);
    const { total, sales, courses } = (await open()).body;
    assert.deepEqual([total, sales], [7204, 3]);
    assert.deepEqual(courses, [
      { id: vue.toString(), title: 'Vue', sales: 1, paid: 5005, fee: 501, earned: 4504 },
      { id: react.toString(), title: 'React 2', sales: 2, paid: 3000, fee: 300, earned: 2700 },
    ]);
  });

  test('are counted in the months of Pakistan, also over a new year', async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: new Date('2027-02-10T10:00:00Z') });
    // 19:00 in UTC is midnight in Pakistan.
    await sell(react, 'React', 100, 10, new Date('2026-12-31T18:59:59Z'));
    await sell(react, 'React', 200, 20, new Date('2026-12-31T19:00:00Z'));
    await sell(react, 'React', 300, 30, new Date('2027-02-01T00:00:00Z'));
    // Too old for the chart, but still part of the total.
    await sell(react, 'React', 1000, 100, new Date('2026-08-15T00:00:00Z'));
    const { months, total } = (await request(app)
      .get('/api/instructor/earnings')
      .set('Cookie', `session=${jwt.sign({}, SECRET, { subject: teacher.user.id, expiresIn: 60 })}`)
      .expect(200)).body;
    assert.deepEqual(months, [
      { month: '2026-09', earned: 0 },
      { month: '2026-10', earned: 0 },
      { month: '2026-11', earned: 0 },
      { month: '2026-12', earned: 90 },
      { month: '2027-01', earned: 180 },
      { month: '2027-02', earned: 270 },
    ]);
    assert.equal(total, 1440);
  });

  test('are private and only for instructors', async () => {
    await sell(react, 'React', 1000, 100);
    const other = await addUser(['instructor']);
    assert.equal((await open(other.cookie)).body.total, 0);
    const student = await addUser(['student']);
    assert.equal((await open(student.cookie)).status, 403);
    assert.equal((await open(null)).status, 401);
  });
});
