import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { after, before, beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Category from '../src/models/Category.js';
import Course from '../src/models/Course.js';
import User from '../src/models/User.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const SCRIPT = fileURLToPath(new URL('../scripts/make-admin.js', import.meta.url));
const UNKNOWN_ID = 'a'.repeat(24);

let database;
let app;
let admin;
let count = 0;

async function addUser(changes = {}) {
  count += 1;
  const user = await User.create({
    fullName: 'Bilal Ahmed',
    email: `user${count}@example.com`,
    passwordHash: 'not-used-here',
    roles: ['student'],
    termsAcceptedAt: new Date(),
    emailVerified: true,
    ...changes,
  });
  return { user, cookie: `session=${jwt.sign({}, SECRET, { subject: user.id, expiresIn: 60 })}` };
}

const send = (method, url, cookie = admin) => {
  const call = request(app)[method](`/api/admin/categories${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const form = (changes = {}) => ({ name: 'Development', description: '', parent: '', visible: true, ...changes });
const add = (changes, cookie) => send('post', '', cookie).send(form(changes));
const change = (id, changes, cookie) => send('put', `/${id}`, cookie).send(form(changes));
const remove = (id, cookie) => send('delete', `/${id}`, cookie);
const list = async () => (await send('get', '')).body.categories;
const publicNames = async () =>
  (await request(app).get('/api/categories')).body.categories.map(({ name }) => name);
// Adds a category and returns it.
const added = async (name, changes) => (await add({ name, ...changes })).body.category;

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await Promise.all([User.init(), Category.init()]);
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Category.deleteMany({}), Course.deleteMany({})]);
  admin = (await addUser({ roles: ['admin'] })).cookie;
});

describe('admin role', () => {
  // Runs outside the server folder, so it cannot read the .env file there.
  const makeAdmin = (...args) =>
    new Promise((resolve) => {
      const env = { ...process.env, MONGO_URI: database.getUri() };
      execFile(process.execPath, [SCRIPT, ...args], { cwd: tmpdir(), env }, (error, stdout, stderr) =>
        resolve({ code: error?.code ?? 0, output: stdout + stderr }),
      );
    });
  const rolesOf = async ({ user }) => [...(await User.findById(user.id)).roles];

  test('sign-up refuses the admin role', async () => {
    const response = await request(app).post('/api/auth/register').send({
      fullName: 'Bilal Ahmed',
      email: 'new@example.com',
      password: 'learning123',
      role: 'admin',
      acceptTerms: true,
    });
    assert.equal(response.status, 400);
    assert.ok(response.body.fields.role);
    assert.equal(await User.countDocuments({ email: 'new@example.com' }), 0);
  });

  test('the script makes a verified account an admin and keeps its other roles', async () => {
    const person = await addUser({ email: 'person@example.com' });
    assert.equal((await send('get', '', person.cookie)).status, 403);

    const first = await makeAdmin(' Person@Example.com ');
    assert.equal(first.code, 0, first.output);
    assert.match(first.output, /is now an admin/);
    assert.deepEqual(await rolesOf(person), ['student', 'admin']);
    assert.equal((await send('get', '', person.cookie)).status, 200);

    assert.match((await makeAdmin('person@example.com')).output, /already an admin/);
    assert.deepEqual(await rolesOf(person), ['student', 'admin']);
  });

  test('the script refuses an unverified, unknown or missing account', async () => {
    const person = await addUser({ email: 'person@example.com', emailVerified: false });
    const [unverified, unknown, missing] = await Promise.all([
      makeAdmin('person@example.com'),
      makeAdmin('nobody@example.com'),
      makeAdmin(),
    ]);
    assert.match(unverified.output, /has not verified/);
    assert.match(unknown.output, /There is no account/);
    assert.match(missing.output, /Write the email/);
    assert.deepEqual([unverified.code, unknown.code, missing.code], [1, 1, 1]);
    assert.deepEqual(await rolesOf(person), ['student']);
  });
});

describe('categories for admins', () => {
  test('are refused without login and for every other role', async () => {
    const { id } = await added('Development');
    const { cookie } = await addUser({ roles: ['student', 'instructor', 'client', 'freelancer'] });
    for (const [who, status] of [['', 401], [cookie, 403]]) {
      assert.equal((await send('get', '', who)).status, status);
      assert.equal((await add({ name: 'Design' }, who)).status, status);
      assert.equal((await change(id, { name: 'Design' }, who)).status, status);
      assert.equal((await remove(id, who)).status, status);
    }
    assert.deepEqual((await list()).map(({ name }) => name), ['Development']);
  });

  test('start empty', async () => {
    assert.deepEqual(await list(), []);
    assert.deepEqual(await publicNames(), []);
  });

  test('are added, changed and deleted', async () => {
    const response = await add({ name: '  Web   & App Development ', description: 'Websites and apps' });
    assert.equal(response.status, 201);
    const { id, ...category } = response.body.category;
    assert.deepEqual(category, {
      name: 'Web & App Development',
      slug: 'web-app-development',
      description: 'Websites and apps',
      parent: null,
      visible: true,
      courses: 0,
    });

    const changed = await change(id, { name: 'Programming', visible: false });
    assert.equal(changed.status, 200);
    assert.equal(changed.body.category.name, 'Programming');
    assert.equal(changed.body.category.slug, 'web-app-development');
    assert.deepEqual(await list(), [changed.body.category]);

    assert.equal((await remove(id)).status, 200);
    assert.deepEqual(await list(), []);
    assert.equal((await remove(id)).status, 404);
    assert.equal((await change(id)).status, 404);
    assert.equal((await change('unknown')).status, 404);
  });

  test('are ordered by name without looking at capital letters', async () => {
    for (const name of ['design', 'Business', 'art', 'Languages']) await add({ name });
    assert.deepEqual((await list()).map(({ name }) => name), ['art', 'Business', 'design', 'Languages']);
  });

  test('have unique names, whatever the capital letters', async () => {
    const design = await added('Design');
    const business = await added('Business');
    for (const response of [await add({ name: 'DESIGN' }), await change(business.id, { name: 'design' })]) {
      assert.equal(response.status, 409);
      assert.ok(response.body.fields.name);
    }
    assert.equal((await change(design.id, { name: 'DESIGN' })).status, 200);

    const atOnce = await Promise.all([add({ name: 'Music' }), add({ name: 'music' })]);
    assert.deepEqual(atOnce.map(({ status }) => status).sort(), [201, 409]);
  });

  test('have different slugs that are safe in an address', async () => {
    const slugs = [];
    for (const name of ['C++', 'C#', 'C 2', 'Café', 'اردو', 'پنجابی']) slugs.push((await added(name)).slug);
    assert.deepEqual(slugs, ['c', 'c-2', 'c-2-2', 'cafe', 'category', 'category-2']);
  });

  test('have one level of parents', async () => {
    const top = await added('Development');
    const child = await added('Web', { parent: top.id });
    const other = await added('Design');
    assert.equal(child.parent, top.id);

    const wrong = {
      'a child as parent': await add({ name: 'React', parent: child.id }),
      'itself as parent': await change(other.id, { name: 'Design', parent: other.id }),
      'a parent for a category with children': await change(top.id, { parent: other.id }),
      'an unknown parent': await add({ name: 'React', parent: UNKNOWN_ID }),
    };
    for (const [what, response] of Object.entries(wrong)) {
      assert.equal(response.status, 400, what);
      assert.deepEqual(Object.keys(response.body.fields), ['parent'], what);
    }

    assert.equal((await change(child.id, { name: 'Web', parent: other.id })).body.category.parent, other.id);
    assert.equal((await change(child.id, { name: 'Web' })).body.category.parent, null);
  });

  test('cannot be deleted while they have children', async () => {
    const top = await added('Development');
    const child = await added('Web', { parent: top.id });
    assert.equal((await remove(top.id)).status, 409);
    assert.equal((await list()).length, 2);
    assert.equal((await remove(child.id)).status, 200);
    assert.equal((await remove(top.id)).status, 200);
  });

  test('show their number of courses and cannot be deleted while they have one', async () => {
    const design = await added('Design');
    const business = await added('Business');
    const { user } = await addUser({ roles: ['instructor'] });
    const course = { instructor: user, category: design.id, level: 'Beginner' };
    const [first] = await Course.create([
      { ...course, title: 'Colours', status: 'published' },
      { ...course, title: 'Shapes' },
    ]);
    assert.deepEqual((await list()).map(({ name, courses }) => [name, courses]), [['Business', 0], ['Design', 2]]);
    assert.equal((await change(design.id, { name: 'Design' })).body.category.courses, 2);

    assert.equal((await remove(design.id)).status, 409);
    await Course.deleteOne({ _id: first.id });
    assert.equal((await remove(design.id)).status, 409);
    assert.equal((await remove(business.id)).status, 200);

    await Course.deleteMany({});
    assert.equal((await remove(design.id)).status, 200);
  });

  test('ignore a claimed slug, id or number of courses', async () => {
    const category = await added('Design', { slug: '../admin', _id: UNKNOWN_ID, id: UNKNOWN_ID, courses: 99 });
    assert.equal(category.slug, 'design');
    assert.equal(category.courses, 0);
    assert.notEqual(category.id, UNKNOWN_ID);
  });

  const wrong = {
    name: ['', 'x', 'x'.repeat(61), '+++', { $ne: null }],
    description: ['x', 'x'.repeat(301)],
    parent: ['development', '123'],
    visible: [undefined, 'true', 1, null],
  };
  for (const [field, values] of Object.entries(wrong)) {
    test(`refuse a wrong ${field}`, async () => {
      const { id } = await added('Development');
      for (const value of values) {
        const changes = { name: 'Design', [field]: value };
        for (const response of [await add(changes), await change(id, changes)]) {
          assert.equal(response.status, 400, JSON.stringify(value));
          assert.deepEqual(Object.keys(response.body.fields), [field], JSON.stringify(value));
        }
      }
      assert.deepEqual((await list()).map(({ name }) => name), ['Development']);
    });
  }
});

describe('categories for everyone', () => {
  test('are the visible ones, without the details for admins', async () => {
    const top = await added('Development', { description: 'Websites and apps' });
    await add({ name: 'Web', parent: top.id });
    await add({ name: 'Photography', visible: false });

    const { status, body } = await request(app).get('/api/categories');
    assert.equal(status, 200);
    assert.deepEqual(body.categories.map(({ name }) => name), ['Development', 'Web']);
    assert.deepEqual(body.categories[0], {
      id: top.id,
      name: 'Development',
      slug: 'development',
      description: 'Websites and apps',
      parent: null,
    });
    assert.equal(body.categories[1].parent, top.id);
  });

  test('leave out the children of a hidden category until it is shown again', async () => {
    const top = await added('Development');
    await add({ name: 'Web', parent: top.id });
    await change(top.id, { visible: false });
    assert.deepEqual(await publicNames(), []);
    await change(top.id, { visible: true });
    assert.deepEqual(await publicNames(), ['Development', 'Web']);
  });
});
