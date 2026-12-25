import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, mock, test } from 'node:test';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';

// A fake email provider. No test sends a real email.

const EMAIL = 'ayesha@example.com';
const KEY = 'test-only-key';
const NAMES = ['NODE_ENV', 'BREVO_API_KEY', 'MAIL_FROM', 'MAIL_FROM_NAME'];
const saved = Object.fromEntries(NAMES.map((name) => [name, process.env[name]]));

let database;
let api;
let emails;
let answer;
let logs;

const settings = (values) => {
  for (const name of NAMES) {
    if (values[name] === undefined) delete process.env[name];
    else process.env[name] = values[name];
  }
};
const LIVE = { NODE_ENV: 'production', BREVO_API_KEY: KEY, MAIL_FROM: 'team@example.com', MAIL_FROM_NAME: 'SkillLoop' };
const fails = () => new Response(JSON.stringify({ code: 'unauthorized', message: `Key ${KEY} for ${EMAIL}` }), { status: 401 });

const register = () =>
  api.post('/api/auth/register').send({ fullName: 'Ayesha Khan', email: EMAIL, password: 'learning123', role: 'student', acceptTerms: true });
const resend = (email = EMAIL) => api.post('/api/auth/resend-code').send({ email });
const forgot = (email = EMAIL) => api.post('/api/auth/forgot-password').send({ email });
const findUser = () => User.findOne({ email: EMAIL }).select('+verification +passwordReset');
const codeIn = (email) => email.body.textContent.match(/\b\d{6}\b/)[0];
const waitFor = async (check) => {
  for (let i = 0; i < 100; i += 1) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.fail('waited too long');
};
// As if the last code was sent some minutes ago.
const age = (field) => User.updateOne({ email: EMAIL }, { [`${field}.sentAt`]: new Date(Date.now() - 120_000) });

before(async () => {
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await User.init();
  api = request(createApp({ authLimit: 1000 }));
  mock.method(globalThis, 'fetch', async (url, { method, headers, body }) => {
    emails.push({ url, method, headers, body: JSON.parse(body) });
    return answer();
  });
  for (const name of ['log', 'error']) mock.method(console, name, (...parts) => logs.push(parts.join(' ')));
});

after(async () => {
  settings(saved);
  mock.restoreAll();
  await mongoose.disconnect();
  await database?.stop();
});

beforeEach(async () => {
  emails = [];
  logs = [];
  answer = () => new Response('{"messageId":"1"}', { status: 201 });
  settings(LIVE);
  await User.deleteMany({});
});

describe('with an email provider', () => {
  test('sends the code to the user and never logs it', async () => {
    assert.equal((await register()).status, 201);
    const [email] = emails;
    assert.equal(email.url, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(email.method, 'POST');
    assert.equal(email.headers['api-key'], KEY);
    assert.deepEqual(email.body.sender, { email: 'team@example.com', name: 'SkillLoop' });
    assert.deepEqual(email.body.to, [{ email: EMAIL }]);
    assert.ok(email.body.htmlContent.includes(codeIn(email)));
    assert.deepEqual(logs, []);

    const verified = await api.post('/api/auth/verify-email').send({ email: EMAIL, code: codeIn(email) });
    assert.equal(verified.status, 200);
  });

  test('sends a reset code', async () => {
    await register();
    assert.equal((await forgot()).status, 200);
    await waitFor(() => emails.length === 2);
    assert.ok(await bcrypt.compare(codeIn(emails[1]), (await findUser()).passwordReset.codeHash));
  });
});

describe('when the provider fails', () => {
  const problems = {
    'refuses the key': () => fails(),
    'has no answer that can be read': () => new Response('<html>', { status: 500 }),
    'cannot be reached': () => {
      throw new TypeError('fetch failed');
    },
    'is too slow': () => {
      throw new DOMException('The operation was aborted', 'TimeoutError');
    },
  };
  for (const [name, problem] of Object.entries(problems)) {
    test(`and ${name}, sign-up says so and can be tried again`, async () => {
      answer = problem;
      const refused = await register();
      assert.equal(refused.status, 502);
      assert.match(refused.body.message, /could not send the email/);
      assert.equal(await User.countDocuments(), 0);
      for (const secret of [KEY, EMAIL, codeIn(emails[0])]) assert.ok(!logs.join('\n').includes(secret));

      answer = () => new Response('{}', { status: 201 });
      assert.equal((await register()).status, 201);
    });
  }

  test('a new code can be asked for at once, and the last one still works', async () => {
    await register();
    await age('verification');
    const before = (await findUser()).verification;
    answer = fails;
    const failed = await resend();
    await waitFor(() => logs.length > 0);
    await waitFor(async () => (await findUser()).verification.codeHash === before.codeHash);
    // The same answer as for an unknown email, so it tells nobody who has an account.
    assert.deepEqual([failed.status, failed.body], [200, (await resend('nobody@example.com')).body]);

    const verified = await api.post('/api/auth/verify-email').send({ email: EMAIL, code: codeIn(emails[0]) });
    assert.equal(verified.status, 200);
  });

  test('a reset code can be asked for again at once', async () => {
    await register();
    answer = fails;
    const failed = await forgot();
    await waitFor(async () => logs.length > 0 && (await findUser()).passwordReset === undefined);
    assert.deepEqual([failed.status, failed.body], [200, (await forgot('nobody@example.com')).body]);

    answer = () => new Response('{}', { status: 201 });
    await forgot();
    await waitFor(() => emails.length === 3);
    assert.ok(await bcrypt.compare(codeIn(emails[2]), (await findUser()).passwordReset.codeHash));
  });

  test('the answer does not wait for the provider', async () => {
    await register();
    let finish;
    answer = () => new Promise((resolve) => (finish = resolve));
    assert.equal((await forgot()).status, 200);
    await waitFor(() => finish);
    finish(new Response('{}', { status: 201 }));
  });
});

describe('without an email provider', () => {
  for (const missing of ['BREVO_API_KEY', 'MAIL_FROM']) {
    test(`the live site refuses when ${missing} is missing`, async () => {
      settings({ ...LIVE, [missing]: undefined });
      for (const response of [await register(), await resend(), await forgot()]) assert.equal(response.status, 503);
      assert.equal(await User.countDocuments(), 0);
      assert.equal(emails.length, 0);
      assert.doesNotMatch(logs.join('\n'), /\b\d{6}\b/);
    });
  }

  test('development prints the code', async () => {
    settings({ NODE_ENV: 'development' });
    assert.equal((await register()).status, 201);
    assert.equal(emails.length, 0);
    assert.match(logs.join('\n'), /\[development\] Verification code for ayesha@example.com: \d{6}/);
  });
});
