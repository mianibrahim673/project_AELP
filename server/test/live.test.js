import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';

// The live site: one server for the website and the API, behind the proxies of the hosting.

const PAGE = '<!doctype html><title>website</title>';
let database;
let folder;
let live;

// Settings are read when the app is made, so production ends right after that.
function createLive(options) {
  const before = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    return request(createApp({ websiteFolder: folder, ...options }));
  } finally {
    if (before === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = before;
  }
}

before(async () => {
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  folder = await mkdtemp(path.join(tmpdir(), 'aelp-website-'));
  await mkdir(path.join(folder, 'assets'));
  await writeFile(path.join(folder, 'index.html'), PAGE);
  await writeFile(path.join(folder, 'assets', 'index-abc.js'), 'let a;');
  live = createLive();
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
  if (folder) await rm(folder, { recursive: true, force: true });
});

describe('the website', () => {
  test('is served on every page address and never kept', async () => {
    for (const address of ['/', '/login', '/instructor/courses/64b000000000000000000000/lessons']) {
      const response = await live.get(address);
      assert.equal(response.status, 200, address);
      assert.equal(response.text, PAGE);
      assert.equal(response.headers['cache-control'], 'no-cache');
    }
  });

  test('has files that browsers may keep', async () => {
    const response = await live.get('/assets/index-abc.js');
    assert.equal(response.status, 200);
    assert.equal(response.headers['cache-control'], 'public, max-age=31536000, immutable');
  });

  test('never answers a missing file or an unknown API address with a page', async () => {
    for (const address of ['/assets/old.js', '/favicon.ico', '/api', '/api/none', '/api/files/none.jpg', '/..%2fpackage.json']) {
      const response = await live.get(address);
      assert.equal(response.status, 404, address);
      assert.match(response.headers['content-type'], /json/);
      assert.doesNotMatch(response.headers['cache-control'] ?? '', /immutable/);
    }
    assert.equal((await live.post('/login')).status, 404);
  });

  test('must be built before the server starts', () => {
    assert.throws(() => createLive({ websiteFolder: path.join(folder, 'none') }), /not built/);
  });

  test('is not served in development', async () => {
    assert.equal((await request(createApp()).get('/')).status, 404);
  });
});

describe('security headers', () => {
  test('are on pages and answers of the live site', async () => {
    for (const address of ['/', '/api/health']) {
      const { headers } = await live.get(address);
      const policy = headers['content-security-policy'];
      assert.match(policy, /default-src 'self'/);
      assert.match(policy, /frame-ancestors 'none'/);
      assert.doesNotMatch(policy, /unsafe/);
      assert.equal(headers['x-content-type-options'], 'nosniff');
      assert.ok(headers['strict-transport-security']);
      assert.equal(headers['x-powered-by'], undefined);
    }
  });

  test('allow no other website to use the API', async () => {
    const response = await live.get('/api/health').set('Origin', 'https://other.example');
    assert.equal(response.headers['access-control-allow-origin'], undefined);
  });
});

describe('limits behind the proxies', () => {
  const VISITOR = '39.32.10.5';
  const CLOUDFLARE = '172.70.1.2';
  // One try to log in. forwarded: the addresses that arrive in X-Forwarded-For.
  const login = (api, ...forwarded) =>
    api
      .post('/api/auth/login')
      .set('X-Forwarded-For', forwarded.join(', '))
      .send({ email: 'nobody@example.com', password: 'learning123' });

  for (const [name, proxies] of [
    ['one proxy', []],
    ['Cloudflare', [CLOUDFLARE]],
    ['Cloudflare and an inner proxy', [CLOUDFLARE, '10.20.30.40']],
  ]) {
    test(`count each visitor alone, behind ${name}`, async () => {
      const api = createLive({ authLimit: 2 });
      for (const status of [401, 401, 429]) {
        assert.equal((await login(api, VISITOR, ...proxies)).status, status);
      }
      assert.equal((await login(api, '39.32.10.6', ...proxies)).status, 401);
    });

    test(`cannot be avoided with a false address, behind ${name}`, async () => {
      const api = createLive({ authLimit: 2 });
      const statuses = [];
      for (const fake of ['1.1.1.1', '2.2.2.2', '10.0.0.1', CLOUDFLARE]) {
        statuses.push((await login(api, fake, VISITOR, ...proxies)).status);
      }
      assert.deepEqual(statuses, [401, 401, 429, 429]);
    });
  }

  test('ignore the header in development', async () => {
    const api = request(createApp({ authLimit: 2 }));
    const statuses = [];
    for (const fake of ['1.1.1.1', '2.2.2.2', '3.3.3.3']) statuses.push((await login(api, fake)).status);
    assert.deepEqual(statuses, [401, 401, 429]);
  });
});
