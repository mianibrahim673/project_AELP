import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, mock, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import sharp from 'sharp';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Category from '../src/models/Category.js';
import Course from '../src/models/Course.js';
import User from '../src/models/User.js';
import { isDay, today } from '../src/utils/day.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const UNKNOWN_ID = 'a'.repeat(24);

const DESCRIPTION = 'Learn the types that make a JavaScript project easier to change.';
const NOTHING_YET = [
  'A description of at least 50 characters',
  'At least one lesson',
  'At least one learning outcome',
  'A cover image',
  'A price, or the choice "Free course"',
];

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
const missing = ({ checklist }) => checklist.filter(({ done }) => !done).map(({ need }) => need);
const setPrice = (id, changes, cookie) => send('put', `/${id}/price`, cookie).send({ price: 3500, publishOn: '', ...changes });
const submit = (id, cookie) => send('post', `/${id}/submit`, cookie);
const withdraw = (id, cookie) => send('post', `/${id}/withdraw`, cookie);
// Adds a lesson with a video. The uploads themselves are tested in lesson.test.js.
const addLesson = (id) => {
  const section = new mongoose.Types.ObjectId();
  return Course.updateOne(
    { _id: id },
    { sections: [{ _id: section, title: 'Start' }], lessons: [{ title: 'Why types?', section, file: 'a.mp4' }] },
  );
};
// Adds a course that has everything except lessons.
async function addComplete() {
  const { id } = await added({ description: DESCRIPTION, outcomes: ['Write types'] });
  await uploadCover(id, await picture());
  await setPrice(id);
  return id;
}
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
  mock.restoreAll();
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
    const { id, updatedAt, checklist, resources, sections, lessons, ...course } = response.body.course;
    assert.deepEqual([resources, sections, lessons], [[], [], []]);
    assert.deepEqual(missing({ checklist }), NOTHING_YET);
    assert.ok(updatedAt);
    assert.deepEqual(course, {
      title: 'TypeScript basics',
      description: '',
      category: { id: design.id, name: 'Design' },
      level: 'Beginner',
      outcomes: [],
      status: 'draft',
      coverUrl: null,
      price: null,
      publishOn: null,
      waitsUntil: null,
      refusal: null,
      pendingEdit: null,
      rating: null,
    });
    const priceRules = { minPrice: 100, maxPrice: 100000, feePercent: 10 };
    const { resourceRules, lessonRules, ...opened } = (await open(id)).body;
    assert.deepEqual(opened, { ...response.body, priceRules });
    assert.deepEqual([resourceRules.maxMegabytes, lessonRules.maxMegabytes], [50, 500]);
    assert.deepEqual(await list(), [{ id, updatedAt, ...course, students: 0 }]);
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
    const claimed = { instructor: other.user.id, status: 'published', price: 5000, publishOn: '2099-01-01', students: 99, rating: 5, _id: UNKNOWN_ID };
    const course = await added(claimed);
    assert.notEqual(course.id, UNKNOWN_ID);
    for (const result of [course, (await change(course.id, claimed)).body.course]) {
      assert.equal(result.status, 'draft');
      assert.equal(result.price, null);
      assert.equal(result.rating, null);
    }
    assert.equal((await list())[0].students, 0);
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
      assert.equal((await setPrice(id, {}, who)).status, status);
      assert.equal((await submit(id, who)).status, status);
      assert.equal((await withdraw(id, who)).status, status);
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
    assert.deepEqual(missing((await open(id)).body.course), NOTHING_YET);

    const [, lesson, , cover, price] = NOTHING_YET;
    const { course } = (await change(id, { description: DESCRIPTION, outcomes: ['Write types'] })).body;
    assert.deepEqual(missing(course), [lesson, cover, price]);
    assert.deepEqual(missing((await uploadCover(id, await picture())).body), [lesson, price]);
    const removed = (await send('delete', `/${id}/cover`)).body;
    assert.equal(removed.coverUrl, null);
    assert.deepEqual(missing(removed), [lesson, cover, price]);
    assert.deepEqual(missing((await setPrice(id, { price: 0 })).body.course), [lesson, cover]);
  });

  test('works for a draft from before the description existed', async () => {
    const { id } = await added();
    await Course.collection.updateOne({}, { $unset: { description: 1, outcomes: 1, cover: 1, price: 1, publishOn: 1 } });
    const { course } = (await open(id)).body;
    assert.deepEqual([course.description, course.outcomes, course.coverUrl, course.price], ['', [], null, null]);
    assert.deepEqual(missing(course), NOTHING_YET);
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

describe('course price', () => {
  test('is saved, can be free, and can be taken back', async () => {
    const { id } = await added();
    for (const [price, publishOn] of [[3500, today()], [100, '2099-12-31'], [100000, ''], [0, ''], [null, '']]) {
      const response = await setPrice(id, { price, publishOn });
      assert.equal(response.status, 200);
      assert.equal(response.body.course.price, price);
      assert.equal(response.body.course.publishOn, publishOn || null);
      assert.equal((await list())[0].price, price);
      assert.equal(response.body.course.checklist.at(-1).done, price !== null);
    }
  });

  test('stays when the course information is saved', async () => {
    const { id } = await added();
    await setPrice(id, { publishOn: '2099-12-31' });
    const { course } = (await change(id, { title: 'New title', price: 1, publishOn: '' })).body;
    assert.deepEqual([course.price, course.publishOn], [3500, '2099-12-31']);
  });

  test('refuses wrong prices and days', async () => {
    const { id } = await added();
    const wrong = {
      price: [undefined, '3500', '', 99, -1, 100001, 3500.5, true, [3500], { $gt: 0 }],
      publishOn: ['2020-01-01', '2099-02-30', '2099-13-01', '31-12-2099', 'tomorrow', '2099-12-31T10:00:00Z'],
    };
    for (const [field, values] of Object.entries(wrong)) {
      for (const value of values) {
        const response = await setPrice(id, { [field]: value });
        assert.equal(response.status, 400, JSON.stringify(value));
        assert.deepEqual(Object.keys(response.body.fields), [field], JSON.stringify(value));
      }
    }
    assert.equal((await open(id)).body.course.price, null);
  });

  test('keeps a saved day that has passed, but no other old day', async () => {
    const { id } = await added();
    await Course.updateOne({ _id: id }, { publishOn: '2020-01-02' });
    assert.equal((await setPrice(id, { publishOn: '2020-01-02' })).status, 200);
    assert.equal((await setPrice(id, { publishOn: '2020-01-03' })).status, 400);
  });

  test('uses the day in Pakistan', () => {
    assert.equal(today(new Date('2026-12-31T18:59:59Z')), '2026-12-31');
    assert.equal(today(new Date('2026-12-31T19:00:00Z')), '2027-01-01');
    assert.deepEqual(['2028-02-29', '2027-02-29', '2027-00-10', ''].map(isDay), [true, false, false, false]);
  });

  test('of someone else is not found', async () => {
    const { id } = await added();
    const { cookie } = await addUser();
    for (const call of [setPrice(id, {}, cookie), submit(id, cookie), withdraw(id, cookie), submit(UNKNOWN_ID), withdraw('unknown')]) {
      assert.equal((await call).status, 404);
    }
    assert.equal((await open(id)).body.course.price, null);
  });
});

describe('submitting a course', () => {
  test('is refused while something is missing, and says what', async () => {
    const { id } = await added();
    const empty = await submit(id);
    assert.equal(empty.status, 400);
    for (const need of NOTHING_YET) assert.ok(empty.body.message.includes(need), need);

    const complete = await submit(await addComplete());
    assert.equal(complete.status, 400);
    assert.equal(complete.body.message, 'This course still needs: At least one lesson');
    assert.equal(await Course.countDocuments({ status: 'draft' }), 2);
  });

  test('works when everything is there, and stops every change until it is withdrawn', async () => {
    const id = await addComplete();
    await addLesson(id);
    const submitted = await submit(id);
    assert.equal(submitted.status, 200);
    assert.equal(submitted.body.course.status, 'review');

    const before = (await open(id)).body.course;
    const files = await readdir(uploads);
    for (const call of [
      change(id, { title: 'Changed' }),
      setPrice(id, { price: 0 }),
      uploadCover(id, await picture()),
      send('delete', `/${id}/cover`),
      remove(id),
      submit(id),
    ]) {
      const response = await call;
      assert.equal(response.status, 409);
      assert.match(response.body.message, /in review/);
    }
    assert.deepEqual((await open(id)).body.course, before);
    assert.deepEqual(await readdir(uploads), files);

    const withdrawn = await withdraw(id);
    assert.equal(withdrawn.status, 200);
    assert.equal(withdrawn.body.course.status, 'draft');
    assert.equal((await withdraw(id)).status, 409);
    assert.equal((await setPrice(id, { price: 0 })).status, 200);
    assert.equal((await submit(id)).status, 200);
  });

  test('checks again when the course changes at the same moment', async () => {
    const id = await addComplete();
    await addLesson(id);
    // Changes the course right after submit has read it.
    const { findOne } = Course;
    mock.method(Course, 'findOne', async (...search) => {
      const course = await findOne.apply(Course, search);
      await Course.updateOne({ _id: id }, { $set: { outcomes: [], updatedAt: new Date(Date.now() + 1000) } });
      return course;
    }, { times: 1 });
    assert.equal((await submit(id)).status, 409);
    assert.equal((await Course.findById(id)).status, 'draft');
  });

  test('never publishes, and a published course cannot be withdrawn, submitted or deleted', async () => {
    const id = await addComplete();
    await addLesson(id);
    const response = await send('post', `/${id}/submit`).send({ status: 'published' });
    assert.equal(response.body.course.status, 'review');
    await Course.updateOne({ _id: id }, { status: 'published' });
    for (const call of [withdraw(id), submit(id), remove(id), uploadCover(id, await picture())]) {
      assert.equal((await call).status, 409);
    }
  });
});

describe('a published course', () => {
  const details = (changes) => ({ description: DESCRIPTION, outcomes: ['Write types'], ...changes });
  const takeBack = (id, cookie) => send('delete', `/${id}/pending-edit`, cookie);
  let id;

  beforeEach(async () => {
    id = await addComplete();
    await addLesson(id);
    await Course.updateOne({ _id: id }, { status: 'published' });
  });

  test('keeps its information while the new one waits for an admin', async () => {
    const code = await addCategory('Code');
    const changes = details({ title: 'TypeScript in depth', category: code.id, level: 'Advanced', outcomes: ['A new one'] });
    const { status, body } = await change(id, changes);
    assert.equal(status, 200);
    for (const course of [body.course, (await open(id)).body.course, (await list())[0]]) {
      assert.deepEqual(
        [course.title, course.category.name, course.level, course.outcomes, course.status],
        ['TypeScript basics', 'Design', 'Beginner', ['Write types'], 'published'],
      );
      const { sentAt, refusal, ...edit } = course.pendingEdit;
      assert.equal(refusal, null);
      assert.ok(Date.now() - Date.parse(sentAt) < 10_000);
      assert.deepEqual(edit, { ...changes, category: { id: code.id, name: 'Code' } });
    }

    // Each version has its own id, so an admin can approve exactly the one that was read.
    const first = (await Course.findById(id)).pendingEdit.id;
    await change(id, details({ title: 'Third title' }));
    const { pendingEdit } = await Course.findById(id);
    assert.equal(pendingEdit.title, 'Third title');
    assert.notEqual(pendingEdit.id, first);
  });

  test('has nothing waiting when the information is the same, or taken back', async () => {
    assert.equal((await change(id, details())).body.course.pendingEdit, null);
    await change(id, details({ title: 'New title' }));
    assert.equal((await change(id, details())).body.course.pendingEdit, null);
    await change(id, details({ title: 'New title' }));
    assert.equal((await takeBack(id)).body.course.pendingEdit, null);
    assert.equal((await list())[0].title, 'TypeScript basics');
  });

  test('refuses information that is not complete, or wrong', async () => {
    const hidden = await addCategory('Hidden', { visible: false });
    for (const [changes, field] of [
      [{ description: 'Too short' }, 'description'],
      [{ outcomes: [] }, 'outcomes'],
      [{ title: '' }, 'title'],
      [{ category: hidden.id }, 'category'],
    ]) {
      const { status, body } = await change(id, details(changes));
      assert.equal(status, 400);
      assert.deepEqual(Object.keys(body.fields), [field]);
    }
    assert.equal((await Course.findById(id)).pendingEdit, null);
  });

  test('gets a new price at once, but can never be without one', async () => {
    const { body } = await setPrice(id, { price: 5000, publishOn: '2099-01-01' });
    assert.deepEqual([body.course.price, body.course.publishOn, body.course.pendingEdit], [5000, null, null]);
    assert.equal((await setPrice(id, { price: 0 })).body.course.price, 0);
    const refused = await setPrice(id, { price: null });
    assert.deepEqual([refused.status, Object.keys(refused.body.fields)], [400, ['price']]);
  });

  test('belongs to its instructor, and nothing changes during a review', async () => {
    const other = await addUser();
    for (const call of [change(id, details(), other.cookie), takeBack(id, other.cookie), setPrice(id, {}, other.cookie)]) {
      assert.equal((await call).status, 404);
    }
    await Course.updateOne({ _id: id }, { status: 'review' });
    for (const call of [change(id, details()), takeBack(id), setPrice(id)]) assert.equal((await call).status, 409);
  });
});
