import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Attendance from '../src/models/Attendance.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';
import Group from '../src/models/Group.js';
import LiveClass from '../src/models/LiveClass.js';
import Notification from '../src/models/Notification.js';
import User from '../src/models/User.js';
import { listAttendance } from '../src/services/attendance.js';
import { remind } from '../src/services/reminders.js';
import { today } from '../src/utils/day.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const UNKNOWN_ID = 'a'.repeat(24);
const MINUTE = 60_000;
const MODELS = [User, Course, Enrollment, Group, LiveClass, Notification, Attendance];

let database;
let app;
let teacher;
let course;
let ayesha;
let bilal;
let count = 0;

async function addUser(roles, fullName) {
  count += 1;
  const user = await User.create({
    fullName,
    email: `user${count}@example.com`,
    passwordHash: 'not-used-here',
    roles,
    termsAcceptedAt: new Date(),
    emailVerified: true,
  });
  return { user, cookie: `session=${jwt.sign({}, SECRET, { subject: user.id, expiresIn: 60 })}` };
}
const addCourse = (title, instructor = teacher.user) =>
  Course.create({ title, instructor, category: UNKNOWN_ID, level: 'Beginner', status: 'published' });
async function enroll(fullName) {
  const one = await addUser(['student'], fullName);
  const createdAt = new Date(Date.now() - 1000 * MINUTE);
  const { id } = await Enrollment.create({ user: one.user, course, createdAt });
  return { ...one, enrollment: id };
}
const send = (method, url, { cookie } = teacher) => request(app)[method](`/api${url}`).set('Cookie', cookie);
const path = () => `/instructor/courses/${course.id}`;
const addGroup = async (name) => {
  const { body } = await send('post', `${path()}/groups`).send({ name }).expect(201);
  return body.groups.find((group) => group.name === name).id;
};
const move = (student, group) => send('put', `${path()}/students/${student.enrollment}/group`).send({ group });
const addClass = (startsIn, group = null, more = {}) => {
  const startsAt = new Date(Date.now() + startsIn * MINUTE);
  const endsAt = new Date(startsAt.getTime() + 60 * MINUTE);
  const meetingUrl = 'https://meet.example.com/abc';
  return LiveClass.create({ course, group, instructor: teacher.user, title: 'Hooks', startsAt, endsAt, meetingUrl, ...more });
};
const form = (more) => ({
  course: course.id,
  title: 'Hooks',
  date: today(new Date(Date.now() + 3 * 24 * 60 * MINUTE)),
  time: '18:00',
  minutes: 60,
  meetingUrl: 'https://meet.example.com/abc',
  ...more,
});
const reminded = async () => (await Notification.find().populate('user')).map(({ user }) => user.fullName).sort();

before(async () => {
  process.env.JWT_SECRET = SECRET;
  for (const name of ['BREVO_API_KEY', 'MAIL_FROM']) delete process.env[name];
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await Promise.all(MODELS.map((model) => model.init()));
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

beforeEach(async () => {
  await Promise.all(MODELS.map((model) => model.deleteMany({})));
  teacher = await addUser(['instructor'], 'Sara Malik');
  course = await addCourse('React');
  ayesha = await enroll('Ayesha');
  bilal = await enroll('Bilal');
});

describe('the groups of a course', () => {
  test('can be added, renamed and deleted', async () => {
    const evening = await addGroup('Evening');
    await addGroup('Adults');
    const { body } = await send('put', `${path()}/groups/${evening}`).send({ name: '  Late   evening ' }).expect(200);
    assert.deepEqual(body.groups.map(({ name }) => name), ['Adults', 'Late evening']);
    await move(ayesha, evening).expect(200);
    const after = (await send('delete', `${path()}/groups/${evening}`).expect(200)).body;
    assert.deepEqual(after.groups.map(({ name }) => name), ['Adults']);
    assert.deepEqual(after.students.map(({ group }) => group), [null, null]);
  });

  test('have a name of their own in the course', async () => {
    const adults = await addGroup('Adults');
    await addGroup('Evening');
    for (const name of ['', 'x', 'x'.repeat(41), { $gt: '' }, 'EVENING']) {
      const answers = [
        await send('post', `${path()}/groups`).send({ name }),
        await send('put', `${path()}/groups/${adults}`).send({ name }),
      ];
      for (const { status, body } of answers) {
        assert.equal(status, name === 'EVENING' ? 409 : 400);
        assert.ok(body.fields.name);
      }
    }
    // The same name in another course is fine, and so is a new way to write the own one.
    await send('put', `${path()}/groups/${adults}`).send({ name: 'ADULTS' }).expect(200);
    const other = await addCourse('Node');
    await send('post', `/instructor/courses/${other.id}/groups`).send({ name: 'Evening' }).expect(201);
  });

  test('are at most 20', async () => {
    for (let i = 1; i <= 20; i += 1) await Group.create({ course, name: `Group ${i}`, key: `group ${i}` });
    await send('post', `${path()}/groups`).send({ name: 'One more' }).expect(409);
  });

  test('have a student only once', async () => {
    const [one, two] = [await addGroup('One'), await addGroup('Two')];
    await move(ayesha, one).expect(200);
    const { body } = await move(ayesha, two).expect(200);
    assert.deepEqual(body.students.map(({ name, group }) => [name, group]), [['Ayesha', two], ['Bilal', null]]);
    assert.equal((await move(ayesha, '')).body.students[0].group, null);
  });

  test('stay with their course and their instructor', async () => {
    const group = await addGroup('Evening');
    const other = await addCourse('Node');
    const foreign = await Group.create({ course: other, name: 'Node group', key: 'node group' });
    for (const wrong of [foreign.id, UNKNOWN_ID, 'x']) await move(ayesha, wrong).expect(404);
    await move({ enrollment: UNKNOWN_ID }, group).expect(404);
    await move({ enrollment: 'x' }, group).expect(404);
    const stranger = await addUser(['instructor'], 'Omar');
    for (const [who, status] of [[stranger, 404], [ayesha, 403]]) {
      await send('post', `${path()}/groups`, who).send({ name: 'Mine' }).expect(status);
      await send('put', `${path()}/groups/${group}`, who).send({ name: 'Mine' }).expect(status);
      await send('delete', `${path()}/groups/${group}`, who).expect(status);
      await send('put', `${path()}/students/${ayesha.enrollment}/group`, who).send({ group }).expect(status);
    }
    await send('delete', `${path()}/groups/${foreign.id}`).expect(404);
    assert.equal(await Group.countDocuments(), 2);
  });

  test('cannot be deleted when they have a class', async () => {
    const group = await addGroup('Evening');
    await addClass(-600, group);
    await send('delete', `${path()}/groups/${group}`).expect(409);
  });
});

describe('a class for one group', () => {
  let group;
  beforeEach(async () => {
    group = await addGroup('Evening');
    await move(ayesha, group);
    // In the group from the start.
    await Enrollment.updateOne({ _id: ayesha.enrollment }, { groupedAt: new Date(Date.now() - 900 * MINUTE) });
  });

  test('is planned and changed by the instructor', async () => {
    const { body } = await send('post', '/instructor/live-classes').send(form({ group })).expect(201);
    assert.deepEqual(body.liveClass.group, { id: group, name: 'Evening' });
    const all = (await send('get', '/instructor/live-classes')).body;
    assert.deepEqual(all.courses[0].groups, [{ id: group, name: 'Evening' }]);
    const url = `/instructor/live-classes/${body.liveClass.id}`;
    assert.equal((await send('put', url).send(form({ group: '' })).expect(200)).body.liveClass.group, null);

    const other = await addCourse('Node');
    const foreign = await Group.create({ course: other, name: 'Node group', key: 'node group' });
    for (const wrong of [foreign.id, UNKNOWN_ID, 'x']) {
      const answers = [
        await send('post', '/instructor/live-classes').send(form({ group: wrong, time: '10:00' })),
        await send('put', url).send(form({ group: wrong })),
      ];
      for (const { status, body: { fields } } of answers) {
        assert.equal(status, 400);
        assert.deepEqual(Object.keys(fields), ['group']);
      }
    }
  });

  test('is there only for its students', async () => {
    const live = await addClass(-5, group);
    const old = await addClass(-600, group, {
      recording: { file: 'x.mp4', name: 'x.mp4', size: 1, uploadedAt: new Date(), shared: true },
    });
    const learn = async (who) => (await send('get', `/student/learning/${course.id}`, who).expect(200)).body.course;
    const mine = await learn(ayesha);
    assert.deepEqual([mine.liveClasses, mine.recordings].map((list) => list.map((one) => one.group)), [['Evening'], ['Evening']]);
    const others = await learn(bilal);
    assert.deepEqual([others.liveClasses, others.recordings], [[], []]);

    const url = `/student/classes/${live.id}`;
    assert.equal((await send('get', url, ayesha).expect(200)).body.liveClass.group, 'Evening');
    await send('post', `${url}/join`, ayesha).expect(200);
    await send('get', url, bilal).expect(404);
    await send('post', `${url}/join`, bilal).expect(404);
    await send('get', `${url}/questions`, bilal).expect(404);
    await send('post', `${url}/questions`, bilal).send({ text: 'May I?', requestId: 'a'.repeat(32) }).expect(404);
    await send('get', `/student/classes/${old.id}/recording`, bilal).expect(404);
  });

  test('has only its students in the attendance', async () => {
    const names = async (liveClass) => (await listAttendance(liveClass)).map(({ name, status }) => [name, status]);
    const old = await addClass(-600, group);
    assert.deepEqual(await names(old), [['Ayesha', 'absent']]);
    // Who comes into the group later was not absent from the older classes.
    await move(bilal, group).expect(200);
    assert.deepEqual(await names(old), [['Ayesha', 'absent']]);
    assert.deepEqual(await names(await addClass(60, group)), [['Ayesha', 'waiting'], ['Bilal', 'waiting']]);
    assert.deepEqual(await names(await addClass(-300)), [['Ayesha', 'absent'], ['Bilal', 'absent']]);
  });

  test('reminds only its students', async () => {
    await addClass(30, group);
    await remind();
    assert.deepEqual(await reminded(), ['Ayesha']);
    // Another group: the reminder goes with the student.
    await move(ayesha, '').expect(200);
    await move(bilal, group).expect(200);
    await remind();
    assert.deepEqual(await reminded(), ['Bilal']);
  });

  test('takes the reminder and the place from the others when it was for everyone', async () => {
    const live = await addClass(10);
    await remind();
    assert.deepEqual(await reminded(), ['Ayesha', 'Bilal']);
    for (const who of [ayesha, bilal]) await send('post', `/student/classes/${live.id}/join`, who).expect(200);
    // The form has whole minutes, so the class starts at one.
    const startsAt = new Date(Math.ceil((Date.now() + 10 * MINUTE) / MINUTE) * MINUTE);
    await LiveClass.updateOne({ _id: live._id }, { startsAt });
    const date = today(startsAt);
    const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit' }).format(startsAt);
    await send('put', `/instructor/live-classes/${live.id}`).send(form({ date, time, group })).expect(200);
    assert.deepEqual(await reminded(), ['Ayesha']);
    assert.equal(await Attendance.countDocuments(), 1);
  });
});

test('a class from before there were groups is for everyone', async () => {
  const { _id } = await addClass(-5);
  await LiveClass.collection.updateOne({ _id }, { $unset: { group: 1 } });
  await Enrollment.collection.updateMany({}, { $unset: { group: 1, groupedAt: 1 } });
  await move(ayesha, await addGroup('Evening')).expect(200);
  for (const who of [ayesha, bilal]) {
    const { liveClasses } = (await send('get', `/student/learning/${course.id}`, who)).body.course;
    assert.deepEqual(liveClasses.map(({ group }) => group), [null]);
    await send('post', `/student/classes/${_id}/join`, who).expect(200);
  }
  assert.equal((await listAttendance(await LiveClass.findById(_id))).length, 2);
});
