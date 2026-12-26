import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Category from '../src/models/Category.js';
import Course from '../src/models/Course.js';
import User from '../src/models/User.js';
import WishlistItem from '../src/models/WishlistItem.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';

let database;
let app;
let student;
let teacher;
let design;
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
const add = (title, changes) =>
  Course.create({
    title,
    instructor: teacher.user._id,
    category: design._id,
    level: 'Beginner',
    price: 3500,
    status: 'published',
    ...changes,
  });
const send = (method, url, cookie = student.cookie) => {
  const call = request(app)[method](`/api/student${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const save = (id, cookie) => send('put', `/wishlist/${id}`, cookie);
const remove = (id, cookie) => send('delete', `/wishlist/${id}`, cookie);
const isSaved = async (id, cookie) => (await send('get', `/courses/${id}/state`, cookie)).body.inWishlist;
const list = async (cookie) => (await send('get', '/wishlist', cookie)).body;
const titles = async (cookie) => (await list(cookie)).courses.map(({ title }) => title);

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await WishlistItem.init();
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

beforeEach(async () => {
  await Promise.all([User, Category, Course, WishlistItem].map((model) => model.deleteMany({})));
  student = await addUser(['student']);
  teacher = await addUser(['instructor']);
  design = await Category.create({ name: 'Design', slug: 'design', visible: true });
});

describe('the wishlist of a student', () => {
  test('keeps courses, the last one first, until they are removed', async () => {
    const [first, second] = [await add('First'), await add('Second')];
    assert.deepEqual(await list(), { courses: [], hidden: 0 });
    assert.equal(await isSaved(second.id), false);
    await save(second.id).expect(200);
    assert.deepEqual((await save(first.id).expect(200)).body, { inWishlist: true });
    assert.equal(await isSaved(second.id), true);
    const { courses } = await list();
    assert.deepEqual(courses.map(({ title }) => title), ['First', 'Second']);
    assert.deepEqual([courses[0].instructor, courses[0].category.name, courses[0].price], ['Ayesha Khan', 'Design', 3500]);

    assert.deepEqual((await remove(first.id).expect(200)).body, { inWishlist: false });
    await remove(first.id).expect(200);
    assert.deepEqual(await titles(), ['Second']);
  });

  test('has a course only once after many clicks', async () => {
    const { id } = await add('React');
    const answers = await Promise.all(Array.from({ length: 10 }, () => save(id)));
    assert.deepEqual([...new Set(answers.map(({ status }) => status))], [200]);
    assert.equal(await WishlistItem.countDocuments(), 1);
  });

  test('leaves out a course that is not published now, and shows it again later', async () => {
    const { id } = await add('React');
    await save(id);
    await Course.updateOne({ _id: id }, { status: 'unpublished' });
    assert.deepEqual(await list(), { courses: [], hidden: 1 });
    await Course.updateOne({ _id: id }, { status: 'published' });
    assert.deepEqual(await titles(), ['React']);
    await Course.updateOne({ _id: id }, { status: 'unpublished' });
    await remove(id).expect(200);
    assert.equal((await list()).hidden, 0);
  });

  test('takes only courses that students can find', async () => {
    for (const changes of [{ status: 'draft' }, { status: 'review' }, { status: 'unpublished' }, { publishOn: '2099-01-01' }]) {
      const { id } = await add('Hidden', changes);
      assert.equal((await save(id)).status, 404);
    }
    for (const id of ['a'.repeat(24), 'x']) assert.equal((await save(id)).status, 404);
    assert.equal(await WishlistItem.countDocuments(), 0);
  });

  test('belongs to one student, and only students have one', async () => {
    const { id } = await add('React');
    const other = await addUser(['student']);
    await save(id);
    assert.deepEqual([await isSaved(id, other.cookie), await titles(other.cookie)], [false, []]);
    await remove(id, other.cookie);
    assert.deepEqual(await titles(), ['React']);
    for (const [cookie, status] of [[teacher.cookie, 403], [null, 401]]) {
      for (const call of [save(id, cookie), remove(id, cookie), send('get', '/wishlist', cookie), send('get', `/courses/${id}/state`, cookie)]) {
        assert.equal((await call).status, status);
      }
    }
  });
});
