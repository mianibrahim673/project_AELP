import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, mock, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { REMINDER_RULES } from '../src/config/liveClasses.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';
import LiveClass from '../src/models/LiveClass.js';
import Notification from '../src/models/Notification.js';
import ReminderCount from '../src/models/ReminderCount.js';
import User from '../src/models/User.js';
import { remind } from '../src/services/reminders.js';
import { today } from '../src/utils/day.js';

// A fake email provider. No test sends a real email.

const SECRET = 'test-only-secret-with-more-than-32-characters';
const MINUTE = 60_000;
const MODELS = [User, Course, Enrollment, LiveClass, Notification, ReminderCount];

let database;
let app;
let teacher;
let student;
let course;
let emails;
let provider;
let count = 0;

const setMail = (isOn) => {
  if (isOn) Object.assign(process.env, { BREVO_API_KEY: 'test-only-key', MAIL_FROM: 'team@example.com' });
  else for (const name of ['BREVO_API_KEY', 'MAIL_FROM']) delete process.env[name];
};
async function addUser(roles, more = {}) {
  count += 1;
  const user = await User.create({
    fullName: `User ${count}`,
    email: `user${count}@example.com`,
    passwordHash: 'not-used-here',
    roles,
    termsAcceptedAt: new Date(),
    emailVerified: true,
    ...more,
  });
  return { user, cookie: `session=${jwt.sign({}, SECRET, { subject: user.id, expiresIn: 60 })}` };
}
const enroll = async (more) => {
  const one = await addUser(['student'], more);
  await Enrollment.create({ user: one.user, course });
  return one;
};
const addClass = (startsIn, title = 'Hooks') => {
  const startsAt = new Date(Date.now() + startsIn * MINUTE);
  const endsAt = new Date(startsAt.getTime() + 60 * MINUTE);
  return LiveClass.create({ course, instructor: teacher.user, title, startsAt, endsAt, meetingUrl: 'https://meet.example.com/abc' });
};
const send = (method, url, cookie = student.cookie) => {
  const call = request(app)[method](`/api${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const list = async (cookie) => (await send('get', '/student/notifications', cookie).expect(200)).body;
const to = () => emails.map(({ to: [{ email }] }) => email).sort();

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await Promise.all(MODELS.map((model) => model.init()));
  app = createApp();
  mock.method(globalThis, 'fetch', async (url, { body }) => {
    emails.push(JSON.parse(body));
    return provider();
  });
  mock.method(console, 'error', () => {});
});

after(async () => {
  setMail(false);
  mock.restoreAll();
  await mongoose.disconnect();
  await database?.stop();
});

beforeEach(async () => {
  await Promise.all(MODELS.map((model) => model.deleteMany({})));
  emails = [];
  provider = () => new Response('{}', { status: 201 });
  setMail(true);
  teacher = await addUser(['instructor']);
  course = await Course.create({
    title: 'React',
    instructor: teacher.user,
    category: new mongoose.Types.ObjectId(),
    level: 'Beginner',
    status: 'published',
  });
  student = await enroll();
});

describe('reminders before a live class', () => {
  test('come once, for classes of the next hour', async () => {
    for (const [startsIn, title] of [[61, 'Later'], [59, 'Soon'], [-1, 'Started']]) await addClass(startsIn, title);
    await addUser(['student']); // not enrolled
    await remind();
    await remind();
    const { notifications, unread } = await list();
    assert.deepEqual(notifications.map(({ liveClass }) => liveClass.title), ['Soon']);
    assert.deepEqual([notifications[0].course, notifications[0].isRead, unread], ['React', false, 1]);
    assert.deepEqual(to(), [student.user.email]);
    // A student who enrolls now is reminded too.
    const late = await enroll();
    await remind();
    assert.deepEqual(to(), [student.user.email, late.user.email].sort());
  });

  test('come once when two servers look at the same moment', async () => {
    for (let index = 0; index < 15; index += 1) await enroll();
    await addClass(30);
    await Promise.all([remind(), remind(), remind()]);
    assert.equal(await Notification.countDocuments(), 16);
    assert.equal(emails.length, 16);
    assert.equal(new Set(to()).size, 16);
    assert.equal((await ReminderCount.findOne()).emails, 16);
  });

  test('have a safe text and no link', async () => {
    const { startsAt } = await addClass(30, 'A <b>new</b> "class" & more');
    await remind();
    const [{ subject, textContent, htmlContent }] = emails;
    assert.match(subject, /^Your live class starts soon/);
    assert.ok(textContent.includes('A <b>new</b> "class" & more'));
    assert.ok(textContent.includes(today(startsAt)));
    assert.doesNotMatch(htmlContent, /<b>|&(?!#)/);
    assert.doesNotMatch(textContent + htmlContent, /https?:/);
  });

  test('come again for a new time, and go away with a cancelled class', async () => {
    const { id } = await addClass(30);
    await remind();
    const start = new Date(Date.now() + 3 * 24 * 60 * MINUTE);
    const body = { title: 'Hooks', date: today(start), time: '18:00', minutes: 60, meetingUrl: 'https://meet.example.com/abc' };
    await send('put', `/instructor/live-classes/${id}`, teacher.cookie).send(body).expect(200);
    assert.equal((await list()).notifications.length, 0);
    await remind();
    assert.equal(emails.length, 1);

    const { startsAt } = await LiveClass.findById(id);
    await remind(new Date(startsAt.getTime() - 50 * MINUTE));
    assert.equal(emails.length, 2);
    assert.equal((await list()).notifications[0].startsAt, startsAt.toISOString());
    await send('delete', `/instructor/live-classes/${id}`, teacher.cookie).expect(200);
    assert.equal(await Notification.countDocuments(), 0);
  });

  test('are not shown or emailed for an old time', async () => {
    const { id, startsAt } = await addClass(30);
    // As if the class was moved after the reminder was written, and before its email.
    await Notification.create({ user: student.user, liveClass: id, startsAt: new Date(startsAt.getTime() + MINUTE) });
    await LiveClass.updateOne({ _id: id }, { startsAt: new Date(startsAt.getTime() + 300 * MINUTE) });
    await remind();
    assert.deepEqual([emails.length, (await list()).notifications.length], [0, 0]);
  });

  test('keep emails for the codes, and never try one twice', async () => {
    const { maxEmailsPerDay } = REMINDER_RULES;
    await enroll();
    await addClass(30);
    await ReminderCount.create({ _id: today(), emails: maxEmailsPerDay - 1 });
    await remind();
    await remind();
    assert.equal(emails.length, 1);
    assert.equal((await ReminderCount.findOne()).emails, maxEmailsPerDay);
    // The reminder on the website is there without an email too.
    assert.equal(await Notification.countDocuments(), 2);

    await ReminderCount.deleteMany();
    provider = () => new Response('{}', { status: 500 });
    await addClass(40, 'Second');
    await remind();
    await remind();
    assert.equal(emails.length, 3);
  });

  test('wait for a server that can send emails', async () => {
    setMail(false);
    await addClass(30);
    await remind();
    assert.deepEqual([emails.length, (await list()).unread], [0, 1]);
    setMail(true);
    await remind();
    assert.equal(emails.length, 1);
  });
});

describe('the notifications of a student', () => {
  test('can be read one by one or all together', async () => {
    await addClass(20, 'One');
    await addClass(30, 'Two');
    await remind();
    const [{ id }] = (await list()).notifications;
    await send('put', `/student/notifications/${id}/read`).expect(200);
    await send('put', `/student/notifications/${id}/read`).expect(200);
    const { notifications, unread } = await list();
    assert.deepEqual([notifications[0].isRead, notifications[1].isRead, unread], [true, false, 1]);
    await send('put', '/student/notifications/read').expect(200);
    assert.equal((await list()).unread, 0);
  });

  test('are private', async () => {
    const other = await enroll();
    await addClass(20);
    await remind();
    const [{ id }] = (await list()).notifications;
    assert.equal((await send('put', `/student/notifications/${id}/read`, other.cookie)).status, 404);
    await send('put', '/student/notifications/read', other.cookie).expect(200);
    assert.equal((await list()).unread, 1);
    assert.equal((await send('put', '/student/notifications/x/read')).status, 404);
    for (const [cookie, status] of [[teacher.cookie, 403], [null, 401]]) {
      assert.equal((await send('get', '/student/notifications', cookie)).status, status);
    }
  });
});
