import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const PASSWORD = 'learning123';
const EMAIL = 'ayesha@example.com';

let database;
let app;
let passwordHash;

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
const login = (changes = {}, client = request(app)) =>
  client.post('/api/auth/login').send({ email: EMAIL, password: PASSWORD, ...changes });
const me = (cookie) => {
  const call = request(app).get('/api/auth/me');
  return cookie ? call.set('Cookie', cookie) : call;
};
const sessionCookie = (response) =>
  (response.headers['set-cookie'] ?? []).find((cookie) => cookie.startsWith('session='));

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await User.init();
  app = createApp({ authLimit: 1000 });
  passwordHash = await bcrypt.hash(PASSWORD, 4);
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
});

beforeEach(async () => {
  process.env.JWT_SECRET = SECRET;
  await User.deleteMany({});
});

describe('login', () => {
  test('starts a session that page scripts cannot read', async () => {
    await addUser();
    const response = await login({ email: ' Ayesha@Example.com ' });

    assert.equal(response.status, 200);
    assert.equal(response.body.user.email, EMAIL);
    assert.deepEqual(response.body.user.roles, ['student']);

    const cookie = sessionCookie(response);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    assert.doesNotMatch(cookie, /Max-Age|Expires/);
    assert.doesNotMatch(response.text, /password|hash|token|\$2/i);
  });

  test('keeps the cookie for 30 days with remember me', async () => {
    await addUser();
    const cookie = sessionCookie(await login({ rememberMe: true }));
    assert.match(cookie, new RegExp(`Max-Age=${30 * 24 * 60 * 60}`));
  });

  test('returns every role of the account', async () => {
    await addUser({ roles: ['student', 'freelancer'] });
    assert.deepEqual((await login()).body.user.roles, ['student', 'freelancer']);
  });

  test('gives the same answer for a wrong password and an unknown email', async () => {
    await addUser();
    const wrongPassword = await login({ password: 'learning124' });
    const unknownEmail = await login({ email: 'nobody@example.com' });

    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.deepEqual(wrongPassword.body, unknownEmail.body);
    assert.equal(sessionCookie(wrongPassword), undefined);
  });

  test('sends unverified users to verification, only with the right password', async () => {
    await addUser({ emailVerified: false });

    const right = await login();
    assert.equal(right.status, 403);
    assert.equal(right.body.code, 'EMAIL_NOT_VERIFIED');
    assert.equal(sessionCookie(right), undefined);

    const wrong = await login({ password: 'learning124' });
    assert.equal(wrong.status, 401);
    assert.equal(wrong.body.code, undefined);
  });

  test('refuses empty values and objects', async () => {
    await addUser();
    const response = await login({ email: { $ne: null }, password: { $ne: null } });
    assert.equal(response.status, 400);
    assert.deepEqual(Object.keys(response.body.fields).sort(), ['email', 'password']);
  });

  for (const secret of [undefined, 'replace-with-a-long-random-text', 'too-short']) {
    test(`starts no session with the secret ${JSON.stringify(secret)}`, async () => {
      await addUser();
      if (secret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = secret;

      const response = await login();
      assert.equal(response.status, 503);
      assert.equal(sessionCookie(response), undefined);
    });
  }

  test('sends the cookie over https only in production', async () => {
    await addUser();
    const before = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      assert.match(sessionCookie(await login()), /Secure/);
    } finally {
      if (before === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = before;
    }
  });

  test('limits the number of tries', async () => {
    const limited = request(createApp({ authLimit: 2 }));
    const statuses = [];
    for (let i = 0; i < 3; i += 1) statuses.push((await login({}, limited)).status);
    assert.deepEqual(statuses, [401, 401, 429]);
  });
});

describe('session', () => {
  const tokenFor = (id, secret = SECRET, options = {}) =>
    `session=${jwt.sign({}, secret, { subject: String(id), expiresIn: 60, ...options })}`;

  test('knows the user after login and forgets them after logout', async () => {
    await addUser();
    const browser = request.agent(app);
    await login({}, browser);

    const known = await browser.get('/api/auth/me');
    assert.equal(known.status, 200);
    assert.equal(known.body.user.email, EMAIL);
    assert.doesNotMatch(known.text, /password|hash|\$2/i);

    assert.equal((await browser.post('/api/auth/logout')).status, 204);
    assert.equal((await browser.get('/api/auth/me')).status, 401);
  });

  test('refuses a missing, changed, foreign, unsigned or expired session', async () => {
    const user = await addUser();
    const good = tokenFor(user.id);
    assert.equal((await me(good)).status, 200);

    const bad = {
      missing: undefined,
      garbage: 'session=abc',
      changed: good.replace(/\.[^.]+\./, `.${Buffer.from(JSON.stringify({ sub: 'x' })).toString('base64url')}.`),
      foreign: tokenFor(user.id, 'another-secret-with-more-than-32-characters'),
      unsigned: `session=${jwt.sign({}, null, { subject: user.id, algorithm: 'none' })}`,
      expired: tokenFor(user.id, SECRET, { expiresIn: -1 }),
    };
    for (const [name, cookie] of Object.entries(bad)) {
      assert.equal((await me(cookie)).status, 401, name);
    }
  });

  test('ends at once for deleted or unverified accounts', async () => {
    const user = await addUser();
    const cookie = tokenFor(user.id);

    await User.updateOne({ _id: user._id }, { emailVerified: false });
    assert.equal((await me(cookie)).status, 401);
    await User.deleteOne({ _id: user._id });
    assert.equal((await me(cookie)).status, 401);
  });
});

test('allows the website, and only the website, to send the cookie', async () => {
  const response = await request(app).get('/api/health').set('Origin', 'https://other.example');
  assert.equal(response.headers['access-control-allow-credentials'], 'true');
  assert.equal(response.headers['access-control-allow-origin'], process.env.WEB_URL || 'http://localhost:5173');
});
