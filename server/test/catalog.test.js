import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Category from '../src/models/Category.js';
import Course from '../src/models/Course.js';
import InstructorProfile from '../src/models/InstructorProfile.js';
import User from '../src/models/User.js';
import { today } from '../src/utils/day.js';

const DAY = 24 * 60 * 60 * 1000;

let database;
let app;
let uploads;
let bilal;
let development;
let design;
let count = 0;

const addInstructor = (fullName) => {
  count += 1;
  return User.create({
    fullName,
    email: `user${count}@example.com`,
    passwordHash: 'not-used-here',
    roles: ['instructor'],
    termsAcceptedAt: new Date(),
    emailVerified: true,
  });
};
const addCategory = (name, changes) => Category.create({ name, slug: name.toLowerCase(), visible: true, ...changes });
const add = (title, changes) =>
  Course.create({
    title,
    instructor: bilal._id,
    category: development._id,
    level: 'Beginner',
    description: 'A secret word: xylophone.',
    price: 3500,
    status: 'published',
    ...changes,
  });
const open = async (query = {}) => (await request(app).get('/api/courses').query(query).expect(200)).body;
const titles = async (q) => (await open({ q })).courses.map(({ title }) => title);

before(async () => {
  process.env.JWT_SECRET = 'test-only-secret-with-more-than-32-characters';
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  uploads = await mkdtemp(path.join(tmpdir(), 'aelp-uploads-'));
  await mkdir(`${uploads}-private`);
  await writeFile(path.join(`${uploads}-private`, 'a.mp4'), 'the video');
  process.env.UPLOADS_DIR = uploads;
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
  for (const folder of [uploads, `${uploads}-private`]) await rm(folder, { recursive: true, force: true });
});

beforeEach(async () => {
  await Promise.all([User, Category, Course, InstructorProfile].map((model) => model.deleteMany({})));
  bilal = await addInstructor('Bilal Ahmed');
  development = await addCategory('Development');
  design = await addCategory('Design');
});

describe('the course catalog', () => {
  test('shows everyone the published courses, the newest first', async () => {
    const tomorrow = today(new Date(Date.now() + DAY));
    for (const status of ['draft', 'review', 'unpublished']) await add(status, { status });
    await add('Later', { publishOn: tomorrow });
    await add('Today', { publishOn: today() });
    const { id } = await add('React for beginners', { cover: 'a.jpg', price: 0 });
    const { courses, total, hasMore } = await open();
    assert.deepEqual([courses.map(({ title }) => title), total, hasMore], [['React for beginners', 'Today'], 2, false]);
    assert.deepEqual(courses[0], {
      id,
      title: 'React for beginners',
      instructor: 'Bilal Ahmed',
      category: { id: development.id, name: 'Development' },
      level: 'Beginner',
      coverUrl: '/files/a.jpg',
      price: 0,
      rating: null,
    });
  });

  test('is searched by title, topic, category and instructor', async () => {
    const zara = await addInstructor('Zara Iqbal');
    const logos = await addCategory('Branding', { parent: design._id });
    await add('React for beginners', { outcomes: ['Write components with hooks'] });
    await add('Brand identity', { category: logos._id, instructor: zara._id });
    for (const [q, expected] of [
      ['REACT', ['React for beginners']],
      ['  react   beginners ', ['React for beginners']],
      ['beginners react', ['React for beginners']],
      ['hooks', ['React for beginners']],
      ['bilal react', ['React for beginners']],
      ['zara', ['Brand identity']],
      ['branding', ['Brand identity']],
      // The parent category also finds the courses of its subcategories.
      ['design', ['Brand identity']],
      ['react design', []],
      // The description is not searched, because long texts match too much.
      ['xylophone', []],
    ]) {
      assert.deepEqual(await titles(q), expected, q);
    }
  });

  test('never matches a hidden category or information that waits', async () => {
    const hidden = await addCategory('Secret', { visible: false });
    const pendingEdit = { title: 'Vue', description: 'x', category: design._id, level: 'Beginner', outcomes: ['Vue'] };
    await add('React', { category: hidden._id, pendingEdit });
    assert.deepEqual(await titles('secret'), []);
    assert.deepEqual(await titles('vue'), []);
    assert.deepEqual(await titles('react'), ['React']);
  });

  test('takes every sign as ordinary text, and ignores wrong values', async () => {
    await add('C++ basics (part 1)');
    await add('پائتھون سیکھیں');
    assert.deepEqual(await titles('c++'), ['C++ basics (part 1)']);
    assert.deepEqual(await titles('(part'), ['C++ basics (part 1)']);
    assert.deepEqual(await titles('پائتھون'), ['پائتھون سیکھیں']);
    for (const q of ['.*', '[a-z]', '^', '$', '\\', 'a|b', '(a+)+$']) assert.deepEqual(await titles(q), [], q);
    for (const query of ['q[$ne]=x', 'q=c&q=d', 'page=0', 'page=-1', 'page=x', 'page[$gt]=1', 'page=1.5']) {
      const { body } = await request(app).get(`/api/courses?${query}`).expect(200);
      assert.equal(body.total, 2, query);
    }
    assert.equal((await open({ q: 'x'.repeat(5000) })).total, 0);
  });

  test('is filtered by category, level, price and rating', async () => {
    const logos = await addCategory('Logos', { parent: design._id });
    await add('Free start', { price: 0 });
    await add('Logo', { category: logos._id, level: 'Advanced', price: 2500 });
    await add('Posters', { category: design._id, price: 2501, rating: 4.4 });
    const filtered = async (query) => (await open(query)).courses.map(({ title }) => title);
    for (const [query, expected] of [
      [{ category: 'development' }, ['Free start']],
      [{ category: 'design' }, ['Posters', 'Logo']],
      [{ category: 'logos' }, ['Logo']],
      [{ category: 'gone' }, []],
      [{ level: 'Beginner' }, ['Posters', 'Free start']],
      [{ price: 'free' }, ['Free start']],
      [{ price: 'paid' }, ['Posters', 'Logo']],
      [{ price: '2500' }, ['Logo', 'Free start']],
      // A course without a rating never matches one.
      [{ rating: '4' }, ['Posters']],
      [{ rating: '5' }, []],
      [{ category: 'design', level: 'Advanced', price: 'paid', q: 'logo' }, ['Logo']],
      [{ category: 'design', price: 'free' }, []],
      // Wrong values count as not chosen.
      [{ level: 'Expert', price: '-5', rating: '9' }, ['Posters', 'Logo', 'Free start']],
    ]) {
      assert.deepEqual(await filtered(query), expected, JSON.stringify(query));
    }
    assert.equal((await open({ rating: '4' })).courses[0].rating, 4.4);
    const { body } = await request(app).get('/api/courses?category[$ne]=x&price[$gt]=0&level[$ne]=x&rating[$gte]=1');
    assert.equal(body.total, 3);

    await Category.updateOne({ _id: design._id }, { visible: false });
    assert.deepEqual(await filtered({ category: 'design' }), []);
  });

  test('comes in pages of 12 without a course twice', async () => {
    for (let number = 1; number <= 25; number += 1) await add(`Course ${number}`);
    const pages = await Promise.all([1, 2, 3, 4].map((page) => open({ q: 'course', page })));
    assert.deepEqual(pages.map(({ courses, hasMore }) => [courses.length, hasMore]), [[12, true], [12, true], [1, false], [0, false]]);
    assert.equal(new Set(pages.flatMap(({ courses }) => courses.map(({ id }) => id))).size, 25);
    assert.equal(pages[0].courses[0].title, 'Course 25');
  });
});

describe('the page of a course', () => {
  const see = (id) => request(app).get(`/api/courses/${id}`);

  test('shows what a student needs before enrolling, and nothing private', async () => {
    const section = new mongoose.Types.ObjectId();
    await InstructorProfile.create({
      user: bilal._id,
      headline: 'Frontend developer',
      qualifications: [{ title: 'BS', institution: 'NUST', year: 2015 }],
      hours: [{ day: 'monday', from: '18:00', to: '20:00' }],
    });
    const { id } = await add('React', {
      outcomes: ['Write components'],
      sections: [{ _id: section, title: 'Start' }],
      lessons: [{ title: 'Why?', section, file: 'secret.mp4', name: 'mine.mp4', size: 5, duration: 480, availableFrom: '2099-01-01' }],
      resources: [{ title: 'Private sheet', name: 'sheet.pdf', file: 'secret.pdf', type: 'pdf', size: 4 }],
      pendingEdit: { title: 'New title', description: 'x', category: design._id, level: 'Beginner', outcomes: ['y'] },
    });
    const { course } = (await see(id).expect(200)).body;
    assert.deepEqual([course.title, course.description, course.price, course.files], ['React', 'A secret word: xylophone.', 3500, 1]);
    assert.deepEqual(course.sections, [{ id: section.toString(), title: 'Start' }]);
    const [{ id: lessonId, ...lesson }] = course.lessons;
    assert.ok(lessonId);
    assert.deepEqual(lesson, { title: 'Why?', section: section.toString(), duration: 480, availableFrom: '2099-01-01', freePreview: false });
    assert.deepEqual([course.instructor.fullName, course.instructor.headline], ['Bilal Ahmed', 'Frontend developer']);
    assert.deepEqual(course.instructor.hours, [{ day: 'monday', from: '18:00', to: '20:00' }]);
    assert.doesNotMatch(JSON.stringify(course), /secret\.|mine\.mp4|sheet|New title|example\.com|proof|pendingEdit|status/i);
  });

  test('works without a profile, an instructor or a category', async () => {
    const plain = await add('Plain');
    assert.equal((await see(plain.id)).body.course.instructor.bio, '');
    const alone = await add('Alone', { instructor: new mongoose.Types.ObjectId(), category: new mongoose.Types.ObjectId() });
    const { course, related } = (await see(alone.id).expect(200)).body;
    assert.deepEqual([course.instructor, course.category, related], [null, null, []]);
  });

  test('opens only a course that students can find', async () => {
    const { id } = await add('React');
    for (const changes of [{ status: 'draft' }, { status: 'review' }, { status: 'unpublished' }, { publishOn: '2099-01-01' }]) {
      await Course.updateOne({ _id: id }, { status: 'published', publishOn: null, ...changes });
      assert.equal((await see(id)).status, 404);
    }
    for (const wrong of ['a'.repeat(24), 'x']) assert.equal((await see(wrong)).status, 404);
  });

  test('suggests three other visible courses of the same category', async () => {
    const { id } = await add('React');
    await add('Hidden', { status: 'draft' });
    await add('Posters', { category: design._id });
    assert.deepEqual((await see(id)).body.related, []);
    for (const title of ['One', 'Two', 'Three', 'Four']) await add(title);
    assert.deepEqual((await see(id)).body.related.map(({ title }) => title), ['Four', 'Three', 'Two']);
  });
});

describe('the free preview of a course', () => {
  const lesson = (title, changes) => ({ title, section, file: 'a.mp4', name: 'a.mp4', size: 9, duration: 8, ...changes });
  const section = new mongoose.Types.ObjectId();
  const watch = (courseId, lessonId) => request(app).get(`/api/courses/${courseId}/lessons/${lessonId}/preview`);
  let course;

  beforeEach(async () => {
    course = await add('React', {
      sections: [{ _id: section, title: 'Start' }],
      lessons: [
        lesson('Free', { freePreview: true }),
        lesson('Locked'),
        lesson('Later', { freePreview: true, availableFrom: '2099-01-01' }),
        lesson('No video', { freePreview: true, file: null }),
        lesson('Open today', { freePreview: true, availableFrom: today() }),
        lesson('Gone', { freePreview: true, file: 'gone.mp4' }),
      ],
    });
  });

  test('plays only free lessons that are open, for everyone', async () => {
    const answers = await Promise.all(course.lessons.map(({ id }) => watch(course.id, id)));
    assert.deepEqual(answers.map(({ status }) => status), [200, 404, 404, 404, 200, 404]);
    const [{ headers, body }] = answers;
    assert.equal(headers['content-type'], 'video/mp4');
    assert.equal(body.toString(), 'the video');
    const { lessons } = (await request(app).get(`/api/courses/${course.id}`)).body.course;
    assert.deepEqual(lessons.map(({ freePreview }) => freePreview), [true, false, false, false, true, true]);

    // The player asks for parts of the video, so a user can jump forward.
    const part = await watch(course.id, course.lessons[0].id).set('Range', 'bytes=4-');
    assert.deepEqual([part.status, part.body.toString()], [206, 'video']);
  });

  test('stops when students cannot find the course any more', async () => {
    const [{ id }] = course.lessons;
    for (const changes of [{ status: 'draft' }, { status: 'review' }, { status: 'unpublished' }, { publishOn: '2099-01-01' }]) {
      await Course.updateOne({ _id: course._id }, { status: 'published', publishOn: null, ...changes });
      assert.equal((await watch(course.id, id)).status, 404);
    }
    await Course.updateOne({ _id: course._id }, { status: 'published', publishOn: null });
    const other = await add('Other');
    for (const [courseId, lessonId] of [[other.id, id], [course.id, 'x'], ['x', id]]) {
      assert.equal((await watch(courseId, lessonId)).status, 404);
    }
  });
});
