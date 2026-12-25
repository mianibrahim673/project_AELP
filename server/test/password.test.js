import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, mock, test } from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import { mailer } from '../src/services/mailer.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const OLD_PASSWORD = 'learning123';
const NEW_PASSWORD = 'teaching456';
const EMAIL = 'ayesha@example.com';

let database;
let app;
let passwordHash;
let sent;

const addUser = (changes = {}) =>
  User.create({
    fullName: 'Ayesha Khan',
    email: EMAIL,
    passwordHash,
    roles: ['student'],
    termsAcceptedAt: new Date(),
    emailVerified: true,
    ...changes,
  });
const forgot = (email = EMAIL, client = request(app)) => client.post('/api/auth/forgot-password').send({ email });
const reset = (code, changes = {}, client = request(app)) =>
  client.post('/api/auth/reset-password').send({ email: EMAIL, code, password: NEW_PASSWORD, ...changes });
const login = (password, client = request(app), email = EMAIL) =>
  client.post('/api/auth/login').send({ email, password });
const wrongCode = (code) => (code === '000000' ? '111111' : '000000');
const findUser = () => User.findOne({ email: EMAIL }).select('+passwordHash +passwordReset +verification');
const letAMinutePass = () =>
  User.updateOne({ email: EMAIL }, { 'passwordReset.sentAt': new Date(Date.now() - 61_000) });

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await User.init();
  app = createApp({ authLimit: 1000 });
  passwordHash = await bcrypt.hash(OLD_PASSWORD, 4);
  mock.method(mailer, 'assertReady', () => {});
  mock.method(mailer, 'sendPasswordResetCode', async (email, code) => sent.push({ email, code }));
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

beforeEach(async () => {
  sent = [];
  await User.deleteMany({});
});

describe('ask for a reset code', () => {
  test('sends a code and stores only its hash', async () => {
    await addUser();
    const response = await forgot(' Ayesha@Example.com ');

    assert.equal(response.status, 200);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].email, EMAIL);
    assert.match(sent[0].code, /^\d{6}$/);
    assert.ok(!response.text.includes(sent[0].code));
    assert.ok(await bcrypt.compare(sent[0].code, (await findUser()).passwordReset.codeHash));
  });

  test('gives the same answer for an unknown email and sends nothing', async () => {
    await addUser();
    const known = await forgot();
    const unknown = await forgot('nobody@example.com');

    assert.equal(unknown.status, known.status);
    assert.deepEqual(unknown.body, known.body);
    assert.equal(sent.length, 1);
  });

  test('sends one code a minute, also when asked twice together', async () => {
    await addUser();
    await Promise.all([forgot(), forgot()]);
    assert.equal(sent.length, 1);

    await letAMinutePass();
    await forgot();
    assert.equal(sent.length, 2);
    if (sent[0].code !== sent[1].code) assert.equal((await reset(sent[0].code)).status, 400);
    assert.equal((await reset(sent[1].code)).status, 204);
  });

  test('changes nothing until the code is used', async () => {
    await addUser();
    await forgot();
    assert.equal((await login(OLD_PASSWORD)).status, 200);
  });

  test('refuses a wrong email and objects', async () => {
    for (const email of ['ayesha', { $ne: null }, null]) {
      const response = await forgot(email);
      assert.equal(response.status, 400);
      assert.ok(response.body.fields.email);
    }
  });
});

describe('set a new password', () => {
  beforeEach(async () => {
    await addUser();
    await forgot();
  });

  test('replaces the old password and uses up the code', async () => {
    assert.equal((await reset(sent[0].code)).status, 204);

    assert.equal((await login(OLD_PASSWORD)).status, 401);
    assert.equal((await login(NEW_PASSWORD)).status, 200);
    assert.equal((await findUser()).passwordReset, undefined);
    assert.equal((await reset(sent[0].code)).status, 400);
  });

  test('works once when sent twice together', async () => {
    const responses = await Promise.all([
      reset(sent[0].code),
      reset(sent[0].code, { password: 'other-password9' }),
    ]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [204, 400]);
  });

  test('refuses a wrong code', async () => {
    assert.equal((await reset(wrongCode(sent[0].code))).status, 400);
    assert.equal((await login(OLD_PASSWORD)).status, 200);
  });

  test('refuses an expired code', async () => {
    await User.updateOne({ email: EMAIL }, { 'passwordReset.expiresAt': new Date(Date.now() - 1000) });
    assert.equal((await reset(sent[0].code)).status, 400);
    assert.equal((await login(OLD_PASSWORD)).status, 200);
  });

  test('refuses the right code after five wrong tries, also when sent together', async () => {
    await Promise.all(Array.from({ length: 5 }, () => reset(wrongCode(sent[0].code))));
    assert.equal((await reset(sent[0].code)).status, 400);
    assert.equal((await login(OLD_PASSWORD)).status, 200);
  });

  test('gives the same answer for an unknown email', async () => {
    const known = await reset(wrongCode(sent[0].code));
    const unknown = await reset('123456', { email: 'nobody@example.com' });
    assert.equal(unknown.status, known.status);
    assert.deepEqual(unknown.body, known.body);
  });

  test('has the same password rules as sign-up, without using up a try', async () => {
    for (const password of ['short1', 'onlyletters', '1234567890', `a1${'x'.repeat(71)}`, { $ne: null }]) {
      const response = await reset(sent[0].code, { password });
      assert.equal(response.status, 400);
      assert.ok(response.body.fields.password);
    }
    assert.equal((await findUser()).passwordReset.attempts, 0);
  });

  test('refuses the current password and keeps the code usable', async () => {
    // More often than the five tries that one code allows.
    for (let i = 0; i < 6; i += 1) {
      const response = await reset(sent[0].code, { password: OLD_PASSWORD });
      assert.equal(response.status, 400);
      assert.match(response.body.fields.password, /current password/);
    }
    assert.equal((await findUser()).passwordReset.attempts, 0);
    assert.equal((await reset(sent[0].code)).status, 204);
  });

  test('does not tell someone without the code that they guessed the current password', async () => {
    const wrong = wrongCode(sent[0].code);
    const current = await reset(wrong, { password: OLD_PASSWORD });
    const other = await reset(wrong);
    assert.equal(current.status, 400);
    assert.deepEqual(current.body, other.body);
    assert.equal((await findUser()).passwordReset.attempts, 2);
  });

  test('refuses objects as email and code', async () => {
    const response = await reset({ $ne: null }, { email: { $ne: null } });
    assert.equal(response.status, 400);
    assert.deepEqual(Object.keys(response.body.fields).sort(), ['code', 'email']);
  });

  test('does not accept a sign-up verification code', async () => {
    const verification = {
      codeHash: await bcrypt.hash('123456', 4),
      expiresAt: new Date(Date.now() + 60_000),
      sentAt: new Date(),
      attempts: 0,
    };
    await User.updateOne({ email: EMAIL }, { $unset: { passwordReset: 1 }, $set: { verification } });
    assert.equal((await reset('123456')).status, 400);
  });
});

describe('sessions after a reset', () => {
  test('ends every session of this user and of nobody else', async () => {
    await addUser();
    await addUser({ email: 'other@example.com' });
    const laptop = request.agent(app);
    const phone = request.agent(app);
    const other = request.agent(app);
    await login(OLD_PASSWORD, laptop);
    await login(OLD_PASSWORD, phone);
    await login(OLD_PASSWORD, other, 'other@example.com');

    await forgot();
    assert.equal((await laptop.get('/api/auth/me')).status, 200);
    await reset(sent[0].code);

    assert.equal((await laptop.get('/api/auth/me')).status, 401);
    assert.equal((await phone.get('/api/auth/me')).status, 401);
    assert.equal((await other.get('/api/auth/me')).status, 200);

    await login(NEW_PASSWORD, laptop);
    assert.equal((await laptop.get('/api/auth/me')).status, 200);
  });

  test('also ends sessions from before AELP-15, which carry no version', async () => {
    const user = await addUser();
    await User.collection.updateOne({ _id: user._id }, { $unset: { sessionVersion: 1 } });
    const cookie = `session=${jwt.sign({}, SECRET, { subject: user.id, expiresIn: 60 })}`;
    const me = () => request(app).get('/api/auth/me').set('Cookie', cookie);

    assert.equal((await me()).status, 200);
    await forgot();
    await reset(sent[0].code);
    assert.equal((await me()).status, 401);
  });
});

test('verifies the email of an unverified account', async () => {
  await addUser({
    emailVerified: false,
    verification: { codeHash: 'x', expiresAt: new Date(), sentAt: new Date() },
  });
  await forgot();
  assert.equal((await findUser()).emailVerified, false);

  await reset(sent[0].code);
  const user = await findUser();
  assert.equal(user.emailVerified, true);
  assert.equal(user.verification, undefined);
  assert.equal((await login(NEW_PASSWORD)).status, 200);
});

test('limits the number of requests on both routes', async () => {
  const limited = request(createApp({ authLimit: 2 }));
  const routes = [
    [() => forgot('nobody@example.com', limited), 200],
    [() => reset('123456', {}, limited), 400],
  ];
  for (const [send, normal] of routes) {
    const statuses = [];
    for (let i = 0; i < 3; i += 1) statuses.push((await send()).status);
    assert.deepEqual(statuses, [normal, normal, 429]);
  }
});

test('stores no code outside development while no email service exists', async () => {
  await addUser();
  mailer.assertReady.mock.restore();
  try {
    assert.equal((await forgot()).status, 503);
    assert.equal((await forgot('nobody@example.com')).status, 503);
    assert.equal((await findUser()).passwordReset, undefined);
  } finally {
    mock.method(mailer, 'assertReady', () => {});
  }
});
