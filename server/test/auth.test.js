import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, mock, test } from 'node:test';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import { mailer } from '../src/services/mailer.js';

const PASSWORD = 'learning123';
const EMAIL = 'ayesha@example.com';
const form = (changes = {}) => ({
  fullName: 'Ayesha Khan',
  email: EMAIL,
  password: PASSWORD,
  role: 'student',
  mainInterest: 'Web development',
  acceptTerms: true,
  ...changes,
});

let database;
let api;
let sent;

const register = (changes) => api.post('/api/auth/register').send(form(changes));
const verify = (code, email = EMAIL) => api.post('/api/auth/verify-email').send({ email, code });
const resend = (email = EMAIL) => api.post('/api/auth/resend-code').send({ email });
const wrongCode = (code) => (code === '000000' ? '111111' : '000000');
const findUser = () => User.findOne({ email: EMAIL }).select('+passwordHash +verification');

before(async () => {
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await User.init();
  api = request(createApp({ authLimit: 1000 }));
  mock.method(mailer, 'assertReady', () => {});
  mock.method(mailer, 'sendVerificationCode', async (email, code) => sent.push({ email, code }));
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

beforeEach(async () => {
  sent = [];
  await User.deleteMany({});
});

describe('register', () => {
  test('creates an unverified account and sends a code', async () => {
    const response = await register({ email: '  Ayesha@Example.com ' });

    assert.equal(response.status, 201);
    assert.equal(response.body.user.email, EMAIL);
    assert.deepEqual(response.body.user.roles, ['student']);
    assert.equal(response.body.user.emailVerified, false);
    assert.equal(sent.length, 1);
    assert.match(sent[0].code, /^\d{6}$/);
  });

  test('stores hashes only and never returns them', async () => {
    const response = await register();
    const user = await findUser();

    assert.ok(await bcrypt.compare(PASSWORD, user.passwordHash));
    assert.ok(await bcrypt.compare(sent[0].code, user.verification.codeHash));
    assert.doesNotMatch(response.text, /password|hash|verification|\$2/i);
    assert.ok(!response.text.includes(sent[0].code));
  });

  for (const role of ['student', 'instructor', 'client', 'freelancer']) {
    test(`accepts the ${role} role`, async () => {
      const response = await register({ role });
      assert.equal(response.status, 201);
      assert.deepEqual(response.body.user.roles, [role]);
    });
  }

  for (const role of ['admin', 'moderator', 'Admin', ['admin'], undefined]) {
    test(`refuses the role ${JSON.stringify(role)}`, async () => {
      const response = await register({ role });
      assert.equal(response.status, 400);
      assert.ok(response.body.fields.role);
      assert.equal(await User.countDocuments(), 0);
    });
  }

  test('ignores extra values such as roles and emailVerified', async () => {
    await register({ roles: ['admin'], emailVerified: true });
    const user = await findUser();
    assert.deepEqual([...user.roles], ['student']);
    assert.equal(user.emailVerified, false);
  });

  test('refuses an email that is already used', async () => {
    await register();
    const response = await register({ email: 'AYESHA@example.com' });
    assert.equal(response.status, 409);
    assert.ok(response.body.fields.email);
    assert.equal(await User.countDocuments(), 1);
  });

  test('creates one account when two sign-ups arrive together', async () => {
    const responses = await Promise.all([register(), register()]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    assert.equal(await User.countDocuments(), 1);
  });

  for (const password of ['short1', 'onlyletters', '1234567890', `a1${'x'.repeat(71)}`]) {
    test(`refuses the weak or too long password "${password.slice(0, 12)}"`, async () => {
      const response = await register({ password });
      assert.equal(response.status, 400);
      assert.ok(response.body.fields.password);
    });
  }

  test('reports every wrong field', async () => {
    const response = await api.post('/api/auth/register').send({ email: { $ne: null } });
    assert.equal(response.status, 400);
    assert.deepEqual(Object.keys(response.body.fields).sort(), [
      'acceptTerms',
      'email',
      'fullName',
      'password',
      'role',
    ]);
  });
});

describe('verify email', () => {
  beforeEach(() => register());

  test('accepts the right code once', async () => {
    const response = await verify(sent[0].code);
    assert.equal(response.status, 200);
    assert.equal(response.body.user.emailVerified, true);

    const user = await findUser();
    assert.equal(user.emailVerified, true);
    assert.equal(user.verification, undefined);
    assert.equal((await verify(sent[0].code)).status, 400);
  });

  test('refuses a wrong code', async () => {
    assert.equal((await verify(wrongCode(sent[0].code))).status, 400);
    assert.equal((await findUser()).emailVerified, false);
  });

  test('refuses an expired code', async () => {
    await User.updateOne({ email: EMAIL }, { 'verification.expiresAt': new Date(Date.now() - 1000) });
    assert.equal((await verify(sent[0].code)).status, 400);
    assert.equal((await findUser()).emailVerified, false);
  });

  test('refuses the right code after five wrong tries, also when sent together', async () => {
    await Promise.all(Array.from({ length: 5 }, () => verify(wrongCode(sent[0].code))));
    assert.equal((await verify(sent[0].code)).status, 400);
    assert.equal((await findUser()).emailVerified, false);
  });

  test('gives the same answer for an unknown email', async () => {
    const known = await verify(wrongCode(sent[0].code));
    const unknown = await verify('123456', 'nobody@example.com');
    assert.equal(unknown.status, known.status);
    assert.deepEqual(unknown.body, known.body);
  });
});

describe('resend code', () => {
  beforeEach(() => register());
  const letAMinutePass = () =>
    User.updateOne({ email: EMAIL }, { 'verification.sentAt': new Date(Date.now() - 61_000) });

  test('sends a new code that replaces the old one', async () => {
    await letAMinutePass();
    assert.equal((await resend()).status, 200);
    assert.equal(sent.length, 2);

    if (sent[0].code !== sent[1].code) {
      assert.equal((await verify(sent[0].code)).status, 400);
    }
    assert.equal((await verify(sent[1].code)).status, 200);
  });

  test('does not send again within a minute', async () => {
    assert.equal((await resend()).status, 200);
    assert.equal(sent.length, 1);
  });

  test('sends nothing to unknown or verified emails, with the same answer', async () => {
    const unknown = await resend('nobody@example.com');
    await letAMinutePass();
    await verify(sent[0].code);
    const verified = await resend();

    assert.equal(sent.length, 1);
    assert.deepEqual(unknown.body, verified.body);
  });
});

test('limits the number of requests', async () => {
  const limited = request(createApp({ authLimit: 2 }));
  const statuses = [];
  for (let i = 0; i < 3; i += 1) {
    statuses.push((await limited.post('/api/auth/resend-code').send({ email: EMAIL })).status);
  }
  assert.deepEqual(statuses, [200, 200, 429]);
});

test('creates no account outside development while no email service exists', async () => {
  mailer.assertReady.mock.restore();
  try {
    assert.equal((await register()).status, 503);
    assert.equal(await User.countDocuments(), 0);
  } finally {
    mock.method(mailer, 'assertReady', () => {});
  }
});
