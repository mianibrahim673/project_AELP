import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import sharp from 'sharp';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Category from '../src/models/Category.js';
import Course from '../src/models/Course.js';
import User from '../src/models/User.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const UNKNOWN_ID = 'a'.repeat(24);

const DESCRIPTION = 'Learn the types that make a JavaScript project easier to change.';
const NOTHING_YET = ['A description of at least 50 characters', 'At least one learning outcome', 'A cover image'];

let database;
let app;
let uploads;
let instructor;
let design;
let count = 0;

async function addUser(roles = ['instructor']) {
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
const addCategory = (name, changes) => Category.create({ name, slug: name.toLowerCase(), visible: true, ...changes });

const send = (method, url, cookie = instructor.cookie) => {
  const call = request(app)[method](`/api/instructor/courses${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const form = (changes) => ({
  title: 'TypeScript basics',
  description: '',
  category: design.id,
  level: 'Beginner',
  outcomes: [],
  ...changes,
});
const add = (changes, cookie) => send('post', '', cookie).send(form(changes));
const change = (id, changes, cookie) => send('put', `/${id}`, cookie).send(form(changes));
const open = (id, cookie) => send('get', `/${id}`, cookie);
const remove = (id, cookie) => send('delete', `/${id}`, cookie);
const list = async (cookie) => (await send('get', '', cookie)).body.courses;
// Adds a course and returns it.
const added = async (changes) => (await add(changes)).body.course;
const uploadCover = (id, file, { cookie, type = 'image/png', client = request(app) } = {}) =>
  client
    .put(`/api/instructor/courses/${id}/cover`)
    .set('Cookie', cookie ?? instructor.cookie)
    .set('Content-Type', type)
    .send(file);
const picture = (format = 'png') =>
  sharp({ create: { width: 900, height: 900, channels: 3, background: '#2447d8' } })[format]().toBuffer();

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await Promise.all([User, Category, Course].map((model) => model.init()));
  uploads = await mkdtemp(path.join(tmpdir(), 'aelp-uploads-'));
  process.env.UPLOADS_DIR = uploads;
  app = createApp({ courseCoverLimit: 1000 });
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
  if (uploads) await rm(uploads, { recursive: true, force: true });
});

beforeEach(async () => {
  await Promise.all([User, Category, Course].map((model) => model.deleteMany({})));
  for (const name of await readdir(uploads)) await rm(path.join(uploads, name));
  instructor = await addUser();
  design = await addCategory('Design');
});

describe('courses of an instructor', () => {
  test('start empty', async () => {
    assert.deepEqual(await list(), []);
  });

  test('are created as a draft with honest values', async () => {
    const response = await add({ title: '  TypeScript basics ' });
    assert.equal(response.status, 201);
    const { id, updatedAt, ...course } = response.body.course;
    assert.ok(updatedAt);
    assert.deepEqual(course, {
      title: 'TypeScript basics',
      description: '',
      category: { id: design.id, name: 'Design' },
      level: 'Beginner',
      outcomes: [],
      status: 'draft',
      coverUrl: null,
      missing: NOTHING_YET,
      students: 0,
      rating: null,
      price: null,
    });
    assert.deepEqual((await open(id)).body, response.body);
    assert.deepEqual(await list(), [response.body.course]);
    assert.ok((await Course.findById(id)).instructor.equals(instructor.user.id));
  });

  test('can be changed, and the last changed one comes first', async () => {
    const first = await added({ title: 'First course' });
    await added({ title: 'Second course' });
    const business = await addCategory('Business');

    const response = await change(first.id, { title: 'React basics', category: business.id, level: 'Advanced' });
    assert.equal(response.status, 200);
    assert.equal(response.body.course.title, 'React basics');
    assert.equal(response.body.course.category.name, 'Business');
    assert.equal(response.body.course.level, 'Advanced');
    assert.deepEqual((await list()).map(({ title }) => title), ['React basics', 'Second course']);
  });

  test('can be deleted while they are a draft', async () => {
    const { id } = await added();
    assert.equal((await remove(id)).status, 200);
    assert.equal((await remove(id)).status, 404);
    assert.equal((await open(id)).status, 404);

    for (const status of ['review', 'published']) {
      const course = await added();
      await Course.updateOne({ _id: course.id }, { status });
      assert.equal((await remove(course.id)).status, 409);
      assert.equal((await open(course.id)).body.course.status, status);
    }
  });

  test('of someone else are not found', async () => {
    const { id } = await added();
    const { cookie } = await addUser();
    for (const response of [await open(id, cookie), await change(id, { title: 'Stolen' }, cookie), await remove(id, cookie)]) {
      assert.equal(response.status, 404);
    }
    assert.deepEqual(await list(cookie), []);
    assert.equal((await list())[0].title, 'TypeScript basics');
  });

  test('that do not exist are not found', async () => {
    for (const id of [UNKNOWN_ID, 'unknown']) {
      assert.equal((await open(id)).status, 404);
      assert.equal((await change(id)).status, 404);
      assert.equal((await remove(id)).status, 404);
    }
  });

  test('ignore a claimed owner, status, price or number of students', async () => {
    const other = await addUser();
    const claimed = { instructor: other.user.id, status: 'published', price: 5000, students: 99, rating: 5, _id: UNKNOWN_ID };
    const course = await added(claimed);
    assert.notEqual(course.id, UNKNOWN_ID);
    for (const result of [course, (await change(course.id, claimed)).body.course]) {
      assert.equal(result.status, 'draft');
      assert.equal(result.price, null);
      assert.equal(result.students, 0);
      assert.equal(result.rating, null);
    }
    assert.deepEqual(await list(other.cookie), []);
  });

  const wrong = {
    title: ['', 'ab', 'x'.repeat(101), { $ne: null }],
    category: ['', 'Design', UNKNOWN_ID, null],
    level: ['', 'beginner', 'Expert', ['Beginner']],
    description: ['x'.repeat(3001)],
    outcomes: [
      undefined,
      'Use types',
      [''],
      ['Use types', 'ab'],
      ['x'.repeat(151)],
      ['Use types', ' use  TYPES '],
      [{ $ne: null }],
      Array.from({ length: 11 }, (_, i) => `Outcome ${i}`),
    ],
  };
  for (const [field, values] of Object.entries(wrong)) {
    test(`refuse a wrong ${field}`, async () => {
      const { id } = await added();
      for (const value of values) {
        for (const response of [await add({ [field]: value }), await change(id, { [field]: value })]) {
          assert.equal(response.status, 400, JSON.stringify(value));
          assert.deepEqual(Object.keys(response.body.fields), [field], JSON.stringify(value));
        }
      }
      assert.equal((await list()).length, 1);
    });
  }

  test('cannot get a hidden category or a child of one', async () => {
    const { id } = await added();
    const hidden = await addCategory('Photography', { visible: false });
    const child = await addCategory('Portraits', { parent: hidden });
    for (const category of [hidden.id, child.id]) {
      assert.equal((await add({ category })).status, 400);
      assert.equal((await change(id, { category })).status, 400);
    }
  });

  test('keep working when their category is hidden later', async () => {
    const { id } = await added();
    await Category.updateOne({ _id: design.id }, { visible: false });
    assert.equal((await open(id)).body.course.category.name, 'Design');
    const response = await change(id, { title: 'New title' });
    assert.equal(response.status, 200);
    assert.equal(response.body.course.title, 'New title');
  });

  test('are refused without login and for other roles', async () => {
    const { id } = await added();
    const { cookie } = await addUser(['student', 'client', 'freelancer', 'admin']);
    for (const [who, status] of [['', 401], [cookie, 403]]) {
      assert.equal((await send('get', '', who)).status, status);
      assert.equal((await add({}, who)).status, status);
      assert.equal((await open(id, who)).status, status);
      assert.equal((await change(id, {}, who)).status, status);
      assert.equal((await remove(id, who)).status, status);
      assert.equal((await uploadCover(id, await picture(), { cookie: who })).status, status);
      assert.equal((await send('delete', `/${id}/cover`, who)).status, status);
    }
    assert.equal(await Course.countDocuments(), 1);
  });
});

describe('course information', () => {
  test('keeps the description and the order of the outcomes', async () => {
    const outcomes = ['Write types', ' Add  interfaces ', 'Avoid any'];
    const { id } = await added({ description: ` ${DESCRIPTION}\nSecond line `, outcomes });
    const { course } = (await open(id)).body;
    assert.equal(course.description, `${DESCRIPTION}\nSecond line`);
    assert.deepEqual(course.outcomes, ['Write types', 'Add interfaces', 'Avoid any']);

    const changed = await change(id, { outcomes: ['Avoid any', 'Write types'] });
    assert.deepEqual(changed.body.course.outcomes, ['Avoid any', 'Write types']);
    assert.equal(changed.body.course.description, '');
  });

  test('says what is missing until everything is there', async () => {
    const { id } = await added({ description: 'Too short' });
    assert.deepEqual((await open(id)).body.course.missing, NOTHING_YET);

    const { course } = (await change(id, { description: DESCRIPTION, outcomes: ['Write types'] })).body;
    assert.deepEqual(course.missing, ['A cover image']);
    assert.deepEqual((await uploadCover(id, await picture())).body.missing, []);
    assert.deepEqual((await send('delete', `/${id}/cover`)).body, { coverUrl: null, missing: ['A cover image'] });
  });

  test('works for a draft from before the description existed', async () => {
    const { id } = await added();
    await Course.collection.updateOne({}, { $unset: { description: 1, outcomes: 1, cover: 1 } });
    const { course } = (await open(id)).body;
    assert.deepEqual([course.description, course.outcomes, course.coverUrl], ['', [], null]);
    assert.deepEqual(course.missing, NOTHING_YET);
  });

  test('has a cover that is cropped, replaced and deleted with the draft', async () => {
    const { id } = await added();
    const first = await uploadCover(id, await picture());
    assert.equal(first.status, 200);
    const file = await request(app).get(`/api${first.body.coverUrl}`);
    const { width, height, format } = await sharp(file.body).metadata();
    assert.deepEqual([width, height, format], [1280, 720, 'jpeg']);

    // Saving the form keeps the cover, also when it claims another one.
    const saved = await change(id, { cover: '../secret.txt', coverUrl: null });
    assert.equal(saved.body.course.coverUrl, first.body.coverUrl);

    const second = await uploadCover(id, await picture('jpeg'), { type: 'image/jpeg' });
    assert.deepEqual(await readdir(uploads), [path.basename(second.body.coverUrl)]);
    assert.equal((await list())[0].coverUrl, second.body.coverUrl);

    await remove(id);
    assert.deepEqual(await readdir(uploads), []);
  });

  test('refuses a cover for the course of someone else', async () => {
    const { id } = await added();
    const { coverUrl } = (await uploadCover(id, await picture())).body;
    const { cookie } = await addUser();
    assert.equal((await uploadCover(id, await picture(), { cookie })).status, 404);
    assert.equal((await send('delete', `/${id}/cover`, cookie)).status, 404);
    assert.equal((await uploadCover(UNKNOWN_ID, await picture())).status, 404);
    assert.equal((await open(id)).body.course.coverUrl, coverUrl);
    assert.equal((await readdir(uploads)).length, 1);
  });

  test('refuses other files, too large ones and too many uploads', async () => {
    const { id } = await added();
    for (const file of [Buffer.from('not a picture'), await picture('gif'), Buffer.alloc(0)]) {
      assert.equal((await uploadCover(id, file)).status, 400);
    }
    assert.equal((await uploadCover(id, Buffer.alloc(5 * 1024 * 1024 + 1, 1))).status, 413);
    assert.deepEqual(await readdir(uploads), []);

    const client = request(createApp({ courseCoverLimit: 1 }));
    assert.equal((await uploadCover(id, Buffer.from('x'), { client })).status, 400);
    assert.equal((await uploadCover(id, Buffer.from('x'), { client })).status, 429);
  });
});
