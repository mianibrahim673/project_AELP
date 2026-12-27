import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Attendance from '../src/models/Attendance.js';
import ClassQuestion from '../src/models/ClassQuestion.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';
import LiveClass from '../src/models/LiveClass.js';
import User from '../src/models/User.js';
import { today } from '../src/utils/day.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const LINK = 'https://meet.example.com/abc';
const MINUTE = 60_000;
const MODELS = [User, Course, Enrollment, LiveClass, Attendance, ClassQuestion];

let database;
let app;
let teacher;
let student;
let course;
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
const send = (method, url, cookie = student.cookie) => {
  const call = request(app)[method](`/api${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const look = (id, cookie) => send('get', `/student/classes/${id}`, cookie);
const join = (id, cookie) => send('post', `/student/classes/${id}/join`, cookie);
// A class of one hour. startsIn: minutes from now, or before now when it is negative.
const addClass = (startsIn) => {
  const startsAt = new Date(Date.now() + startsIn * MINUTE);
  const endsAt = new Date(startsAt.getTime() + 60 * MINUTE);
  return LiveClass.create({ course, instructor: teacher.user, title: 'Hooks', startsAt, endsAt, meetingUrl: LINK });
};

before(async () => {
  process.env.JWT_SECRET = SECRET;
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
  teacher = await addUser(['instructor'], 'Bilal Ahmed');
  student = await addUser(['student'], 'Ayesha Khan');
  course = await Course.create({
    title: 'React',
    instructor: teacher.user,
    category: new mongoose.Types.ObjectId(),
    level: 'Beginner',
    status: 'published',
  });
  await Enrollment.create({ user: student.user, course });
});

describe('joining a live class', () => {
  test('gives the link only from 15 minutes before the start until the end', async () => {
    for (const [startsIn, status] of [[16, 409], [14, 200], [-59, 200], [-61, 409]]) {
      const { id } = await addClass(startsIn);
      assert.doesNotMatch(JSON.stringify((await look(id).expect(200)).body), /meet\.example/);
      const answer = await join(id);
      assert.equal(answer.status, status, `${startsIn} minutes`);
      assert.equal(answer.body.meetingUrl, status === 200 ? LINK : undefined);
      assert.equal(await Attendance.countDocuments({ liveClass: id }), status === 200 ? 1 : 0);
    }
  });

  test('shows the class with the clock of the server', async () => {
    const { id, startsAt, endsAt } = await addClass(5);
    const { liveClass, now } = (await look(id)).body;
    assert.deepEqual(liveClass, {
      id,
      title: 'Hooks',
      course: { id: course.id, title: 'React' },
      instructor: 'Bilal Ahmed',
      group: null,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      minutes: 60,
      opensAt: new Date(startsAt - 15 * MINUTE).toISOString(),
      joined: false,
      hasRecording: false,
    });
    assert.ok(Math.abs(Date.parse(now) - Date.now()) < MINUTE);
  });

  test('remembers only the first click', async () => {
    const { id } = await addClass(0);
    const answers = await Promise.all(Array.from({ length: 8 }, () => join(id)));
    assert.deepEqual([...new Set(answers.map(({ status }) => status))], [200]);
    const [first, ...others] = await Attendance.find();
    assert.equal(others.length, 0);
    await join(id).expect(200);
    assert.deepEqual((await Attendance.findOne()).joinedAt, first.joinedAt);
    assert.equal((await look(id)).body.liveClass.joined, true);
  });

  test('is only for enrolled students, also after the course is unpublished', async () => {
    const { id } = await addClass(0);
    const other = await addUser(['student'], 'Usman Raza');
    for (const [cookie, status] of [[other.cookie, 404], [teacher.cookie, 403], [null, 401]]) {
      assert.equal((await look(id, cookie)).status, status);
      assert.equal((await join(id, cookie)).status, status);
    }
    for (const wrong of ['x', 'a'.repeat(24)]) assert.equal((await join(wrong)).status, 404);
    assert.equal(await Attendance.countDocuments(), 0);
    await Course.updateOne({}, { status: 'unpublished' });
    await join(id).expect(200);
  });

  test('is forgotten when the class is moved or cancelled', async () => {
    const { id } = await addClass(10);
    await join(id).expect(200);
    const url = `/instructor/live-classes/${id}`;
    const body = { title: 'Hooks 2', time: '18:00', minutes: 60, meetingUrl: LINK };
    const later = today(new Date(Date.now() + 3 * 24 * 60 * MINUTE));
    await send('put', url, teacher.cookie).send({ ...body, date: later }).expect(200);
    assert.equal(await Attendance.countDocuments(), 0);
    assert.equal((await join(id)).status, 409);

    await Attendance.create({ liveClass: id, student: student.user, joinedAt: new Date() });
    // Another title does not change who came.
    await send('put', url, teacher.cookie).send({ ...body, title: 'Hooks 3', date: later }).expect(200);
    assert.equal(await Attendance.countDocuments(), 1);
    await send('delete', url, teacher.cookie).expect(200);
    assert.equal(await Attendance.countDocuments(), 0);
    assert.equal((await look(id)).status, 404);
  });
});

describe('questions in a live class', () => {
  const newId = () => {
    count += 1;
    return String(count).padStart(32, '0');
  };
  const read = (id, cookie) => send('get', `/student/classes/${id}/questions`, cookie);
  const ask = (id, text, cookie, requestId = newId()) =>
    send('post', `/student/classes/${id}/questions`, cookie).send({ text, requestId });
  const own = (method, id, questionId = '', cookie = teacher.cookie) =>
    send(method, `/instructor/live-classes/${id}/questions${questionId && `/${questionId}`}`, cookie);
  const texts = ({ body }) => body.questions.map(({ text }) => text);

  test('are for all students of the course and the instructor', async () => {
    const { id } = await addClass(0);
    const second = await addUser(['student'], 'Usman Raza');
    assert.equal((await ask(id, 'May I?', second.cookie)).status, 404);
    await Enrollment.create({ user: second.user, course });
    await ask(id, '  What is a hook? ').expect(200);
    const { body } = await ask(id, 'Why?', second.cookie).expect(200);
    const views = body.questions.map(({ id: questionId, askedAt, ...rest }) => rest);
    assert.deepEqual(views, [
      { name: 'Ayesha Khan', isMine: false, text: 'What is a hook?', isAnswered: false },
      { name: 'Usman Raza', isMine: true, text: 'Why?', isAnswered: false },
    ]);
    const mine = await own('get', id).expect(200);
    assert.deepEqual(texts(mine), ['What is a hook?', 'Why?']);
    assert.equal(mine.body.liveClass.title, 'Hooks');
    // No email or other private detail of a student.
    assert.doesNotMatch(JSON.stringify([body, mine.body]), /@example/);
  });

  test('can be asked only while the class is open, and read also later', async () => {
    for (const [startsIn, status] of [[16, 409], [14, 200], [-59, 200], [-61, 409]]) {
      const { id } = await addClass(startsIn);
      assert.equal((await ask(id, 'Now?')).status, status, `${startsIn} minutes`);
      assert.equal(texts(await read(id).expect(200)).length, status === 200 ? 1 : 0);
    }
  });

  test('have limits, and a double click asks once', async () => {
    const { id } = await addClass(0);
    for (const text of ['', ' a ', 'x'.repeat(501), null, { $gt: '' }]) {
      const { status, body } = await ask(id, text);
      assert.deepEqual([status, Object.keys(body.fields)], [400, ['text']]);
    }
    assert.equal((await ask(id, 'Fine?', undefined, 'x')).status, 400);
    const requestId = newId();
    const answers = await Promise.all(Array.from({ length: 6 }, () => ask(id, 'Once?', undefined, requestId)));
    assert.deepEqual([...new Set(answers.map(({ status }) => status))], [200]);
    assert.deepEqual(texts(await read(id)), ['Once?']);
    for (let index = 2; index <= 20; index += 1) await ask(id, `Question ${index}`).expect(200);
    assert.equal((await ask(id, 'Too many')).status, 409);
    // The same request again is still fine.
    await ask(id, 'Once?', undefined, requestId).expect(200);
  });

  test('can be marked and removed only by the own instructor', async () => {
    const { id } = await addClass(-61);
    const other = await addClass(200);
    const { id: questionId } = await ClassQuestion.create({ liveClass: id, student: student.user, text: 'Why?', requestId: newId() });
    const mark = (isAnswered, cookie, classId = id) => own('put', classId, questionId, cookie).send({ isAnswered });
    assert.equal((await mark(true).expect(200)).body.questions[0].isAnswered, true);
    assert.equal((await read(id)).body.questions[0].isAnswered, true);
    assert.equal((await mark(false).expect(200)).body.questions[0].isAnswered, false);
    assert.equal((await mark('true')).status, 400);

    const stranger = await addUser(['instructor'], 'Sara Malik');
    for (const [cookie, status] of [[stranger.cookie, 404], [student.cookie, 403], [null, 401]]) {
      assert.equal((await own('get', id, '', cookie)).status, status);
      assert.equal((await mark(true, cookie)).status, status);
      assert.equal((await own('delete', id, questionId, cookie)).status, status);
    }
    // A question belongs to one class.
    assert.equal((await mark(true, undefined, other.id)).status, 404);
    assert.equal((await own('delete', id, 'x')).status, 404);
    assert.deepEqual(texts(await own('delete', id, questionId).expect(200)), []);
    assert.equal((await own('delete', id, questionId)).status, 404);
  });

  test('go away with a cancelled class', async () => {
    const { id } = await addClass(5);
    await ask(id, 'Early?').expect(200);
    await send('delete', `/instructor/live-classes/${id}`, teacher.cookie).expect(200);
    assert.equal(await ClassQuestion.countDocuments(), 0);
    assert.equal((await read(id)).status, 404);
  });
});

describe('the attendance of a live class', () => {
  const open = (id, cookie = teacher.cookie) => send('get', `/instructor/live-classes/${id}/attendance`, cookie);
  const download = (id, cookie = teacher.cookie) => send('get', `/instructor/live-classes/${id}/attendance.csv`, cookie);
  // A student who enrolled some minutes from now, or before now when it is negative.
  const enroll = async (fullName, minutes = -500) => {
    const one = await addUser(['student'], fullName);
    await Enrollment.create({ user: one.user, course, createdAt: new Date(Date.now() + minutes * MINUTE) });
    return one;
  };
  const came = (liveClass, { user }, seconds) =>
    Attendance.create({ liveClass, student: user, joinedAt: new Date(liveClass.startsAt.getTime() + seconds * 1000) });
  const statuses = ({ body }) => body.students.map(({ name, status }) => [name, status]);

  test('says who was present, late or absent', async () => {
    const liveClass = await addClass(-61);
    const [early, inTime, late] = [await enroll('Zara'), await enroll('bilal'), await enroll('Ali')];
    await enroll('Mina');
    await came(liveClass, early, -600);
    await came(liveClass, inTime, 600);
    await came(liveClass, late, 601);
    // These two enrolled after the start. Only the one who came is in the list.
    await enroll('Too late', -30);
    await came(liveClass, await enroll('New one', -30), 2400);
    const answer = await open(liveClass.id).expect(200);
    assert.deepEqual(statuses(answer), [
      ['Ali', 'late'],
      ['bilal', 'present'],
      ['Mina', 'absent'],
      ['New one', 'late'],
      ['Zara', 'present'],
    ]);
    assert.deepEqual([answer.body.hasEnded, answer.body.lateAfterMinutes], [true, 10]);
    assert.equal(answer.body.students[2].joinedAt, null);
    assert.doesNotMatch(JSON.stringify(answer.body), /@example/);
  });

  test('calls nobody absent before the end, and follows the join click', async () => {
    const { id } = await addClass(-20);
    const one = await enroll('Mina');
    assert.deepEqual(statuses(await open(id)), [['Mina', 'waiting']]);
    await join(id, one.cookie).expect(200);
    assert.deepEqual(statuses(await open(id)), [['Mina', 'late']]);
  });

  test('keeps a student who came and is not enrolled any more', async () => {
    const liveClass = await addClass(-61);
    const one = await enroll('Mina');
    await came(liveClass, one, 0);
    await Enrollment.deleteOne({ user: one.user });
    assert.deepEqual(statuses(await open(liveClass.id)), [['Mina', 'present']]);
    await User.deleteOne({ _id: one.user });
    assert.deepEqual(statuses(await open(liveClass.id)), []);
  });

  test('can be exported without formulas in the cells', async () => {
    const liveClass = await LiveClass.create({
      course,
      instructor: teacher.user,
      title: 'Hooks',
      startsAt: new Date('2026-01-05T19:30:00Z'),
      endsAt: new Date('2026-01-05T20:30:00Z'),
      meetingUrl: LINK,
    });
    const names = ['=1+1', '+92', '-5', '@SUM(A1)', 'A "B", C', 'عائشہ'];
    const students = [];
    for (const name of names) students.push(await enroll(name, -1_000_000));
    await came(liveClass, students[4], 60);
    const { headers, text } = await download(liveClass.id).expect(200);
    assert.match(headers['content-type'], /^text\/csv; charset=utf-8/);
    // 19:30 in London is after midnight in Pakistan.
    assert.equal(headers['content-disposition'], 'attachment; filename="attendance-2026-01-06.csv"');
    assert.ok(text.startsWith('\uFEFF"Student","Joined (Pakistan time)","Status"\r\n'));
    for (const name of names.slice(0, 4)) assert.ok(text.includes(`"'${name}","","Absent"`), name);
    assert.ok(text.includes('"A ""B"", C","2026-01-06 00:31","Present"'));
    assert.ok(text.includes('"عائشہ"'));
  });

  test('is only for the own instructor', async () => {
    const { id } = await addClass(0);
    const stranger = await addUser(['instructor'], 'Sara Malik');
    for (const [cookie, status] of [[stranger.cookie, 404], [student.cookie, 403], [null, 401]]) {
      assert.equal((await open(id, cookie)).status, status);
      assert.equal((await download(id, cookie)).status, status);
    }
    assert.equal((await open('x')).status, 404);
  });
});
