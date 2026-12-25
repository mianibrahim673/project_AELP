import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import sharp from 'sharp';
import request from 'supertest';
import { createApp } from '../src/app.js';
import ClientProfile from '../src/models/ClientProfile.js';
import InstructorProfile from '../src/models/InstructorProfile.js';
import StudentProfile from '../src/models/StudentProfile.js';
import User from '../src/models/User.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const form = (changes = {}) => ({
  fullName: 'Bilal Ahmed',
  headline: 'Frontend instructor',
  bio: 'I have taught React and CSS to beginners for five years.',
  language: 'English and Urdu',
  website: 'https://example.com/bilal',
  ...changes,
});

// The collections with the details of each role.
const PROFILES = [InstructorProfile, ClientProfile, StudentProfile];

let database;
let app;
let uploads;
let count = 0;

// Returns a new user together with the cookie that logs them in.
async function addUser(changes = {}) {
  count += 1;
  const user = await User.create({
    fullName: 'Bilal Ahmed',
    email: `user${count}@example.com`,
    passwordHash: 'not-used-here',
    roles: ['instructor'],
    termsAcceptedAt: new Date(),
    emailVerified: true,
    ...changes,
  });
  return { user, cookie: `session=${jwt.sign({}, SECRET, { subject: user.id, expiresIn: 60 })}` };
}
const send = (method, url, cookie, client = request(app)) => {
  const call = client[method](`/api/profile${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const read = (cookie) => send('get', '/instructor', cookie);
const save = (cookie, changes) => send('put', '/instructor', cookie).send(form(changes));
const upload = (cookie, file, type = 'image/png', client) =>
  send('put', '/photo', cookie, client).set('Content-Type', type).send(file);
const picture = (format = 'png') =>
  sharp({ create: { width: 900, height: 600, channels: 3, background: '#2447d8' } })[format]();

before(async () => {
  process.env.JWT_SECRET = SECRET;
  uploads = await mkdtemp(path.join(tmpdir(), 'aelp-uploads-'));
  process.env.UPLOADS_DIR = uploads;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await Promise.all([User, ...PROFILES].map((model) => model.init()));
  app = createApp({ photoLimit: 1000 });
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
  if (uploads) await rm(uploads, { recursive: true, force: true });
});

beforeEach(async () => {
  await Promise.all([User, ...PROFILES].map((model) => model.deleteMany({})));
  for (const name of await readdir(uploads)) await rm(path.join(uploads, name));
});

describe('instructor profile', () => {
  test('starts with the name from sign-up and is not verified', async () => {
    const { cookie } = await addUser();
    const response = await read(cookie);
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.profile, {
      fullName: 'Bilal Ahmed',
      photoUrl: null,
      headline: '',
      bio: '',
      language: '',
      website: '',
      verified: false,
    });
  });

  test('is created once and then changed', async () => {
    const { cookie } = await addUser();
    assert.equal((await save(cookie)).status, 200);
    const response = await save(cookie, { fullName: ' Bilal A. Khan ', headline: 'React instructor' });

    assert.equal(response.body.profile.fullName, 'Bilal A. Khan');
    assert.equal(response.body.profile.headline, 'React instructor');
    assert.deepEqual((await read(cookie)).body, response.body);
    assert.equal(await InstructorProfile.countDocuments(), 1);

    const me = await request(app).get('/api/auth/me').set('Cookie', cookie);
    assert.equal(me.body.user.fullName, 'Bilal A. Khan');
  });

  test('changes only the profile of the logged-in user', async () => {
    const first = await addUser();
    const second = await addUser({ fullName: 'Sana Tariq' });
    await save(second.cookie, { fullName: 'Sana Tariq', headline: 'Design instructor' });

    await save(first.cookie, { user: second.user.id, id: second.user.id, _id: second.user.id });

    const { profile } = (await read(second.cookie)).body;
    assert.equal(profile.fullName, 'Sana Tariq');
    assert.equal(profile.headline, 'Design instructor');
    assert.equal((await read(first.cookie)).body.profile.headline, 'Frontend instructor');
  });

  test('ignores role, email, photo and verified', async () => {
    const { user, cookie } = await addUser();
    const response = await save(cookie, {
      roles: ['admin'],
      role: 'admin',
      email: 'new@example.com',
      photo: '../secret.txt',
      verified: true,
    });
    assert.equal(response.status, 200);
    assert.equal(response.body.profile.verified, false);

    const stored = await User.findById(user.id);
    assert.deepEqual([...stored.roles], ['instructor']);
    assert.equal(stored.email, user.email);
    assert.equal(stored.photo, undefined);
  });

  test('stays verified until the name changes', async () => {
    const { user, cookie } = await addUser();
    await save(cookie);
    await InstructorProfile.updateOne({ user: user.id }, { verified: true });

    assert.equal((await save(cookie, { headline: 'React instructor' })).body.profile.verified, true);
    assert.equal((await save(cookie, { fullName: 'Another Name' })).body.profile.verified, false);
  });

  test('is refused without login and for other roles', async () => {
    const { cookie } = await addUser({ roles: ['student', 'client', 'freelancer'] });
    assert.equal((await read()).status, 401);
    assert.equal((await save()).status, 401);
    assert.equal((await read(cookie)).status, 403);
    assert.equal((await save(cookie)).status, 403);
    assert.equal(await InstructorProfile.countDocuments(), 0);
  });

  test('works for someone with several roles', async () => {
    const { cookie } = await addUser({ roles: ['student', 'instructor'] });
    assert.equal((await save(cookie)).status, 200);
  });

  test('allows an empty website', async () => {
    const { cookie } = await addUser();
    const response = await save(cookie, { website: '' });
    assert.equal(response.status, 200);
    assert.equal(response.body.profile.website, '');
  });

  const invalid = {
    fullName: ['', 'B', 'x'.repeat(81), { $ne: null }],
    headline: ['', 'ab', 'x'.repeat(81), ['Frontend']],
    bio: ['', 'too short', 'x'.repeat(1001), 5],
    language: ['', 'Klingon', { $gt: '' }],
    website: [
      'example.com',
      'javascript:alert(1)',
      'data:text/html,hi',
      'ftp://example.com',
      'https://',
      'https://user:pass@example.com',
      'https://localhost',
      `https://example.com/${'x'.repeat(200)}`,
    ],
  };
  for (const [field, values] of Object.entries(invalid)) {
    test(`refuses a wrong ${field} and saves nothing`, async () => {
      const { cookie } = await addUser();
      for (const value of values) {
        const response = await save(cookie, { [field]: value });
        assert.equal(response.status, 400, JSON.stringify(value));
        assert.deepEqual(Object.keys(response.body.fields), [field], JSON.stringify(value));
      }
      assert.equal(await InstructorProfile.countDocuments(), 0);
    });
  }
});

describe('client profile', () => {
  const clientForm = (changes = {}) => ({
    fullName: 'Hina Malik',
    companyName: 'Malik Studio',
    industry: 'Media and design',
    location: 'Lahore',
    about: 'We design brands and websites for small shops.',
    ...changes,
  });
  const addClient = (changes) => addUser({ fullName: 'Hina Malik', roles: ['client'], ...changes });
  const readClient = (cookie) => send('get', '/client', cookie);
  const saveClient = (cookie, changes) => send('put', '/client', cookie).send(clientForm(changes));

  test('starts with the name and the real email from sign-up', async () => {
    const { user, cookie } = await addClient();
    const response = await readClient(cookie);
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.profile, {
      fullName: 'Hina Malik',
      photoUrl: null,
      email: user.email,
      emailVerified: true,
      companyName: '',
      industry: '',
      location: '',
      about: '',
    });
  });

  test('is created once and then changed', async () => {
    const { cookie } = await addClient();
    assert.equal((await saveClient(cookie)).status, 200);
    const response = await saveClient(cookie, { fullName: 'Hina M. Malik', location: ' Karachi ' });

    assert.equal(response.body.profile.location, 'Karachi');
    assert.equal(response.body.profile.companyName, 'Malik Studio');
    assert.deepEqual((await readClient(cookie)).body, response.body);
    assert.equal(await ClientProfile.countDocuments(), 1);
  });

  test('allows a client without a company', async () => {
    const { cookie } = await addClient();
    await saveClient(cookie);
    const response = await saveClient(cookie, { companyName: '' });
    assert.equal(response.status, 200);
    assert.equal(response.body.profile.companyName, '');
  });

  test('changes only the profile of the logged-in user', async () => {
    const first = await addClient();
    const second = await addClient();
    await saveClient(second.cookie, { companyName: 'Second Company' });
    await saveClient(first.cookie, { user: second.user.id, id: second.user.id, _id: second.user.id });
    assert.equal((await readClient(second.cookie)).body.profile.companyName, 'Second Company');
  });

  test('ignores role, email, verified and a rating', async () => {
    const { user, cookie } = await addClient();
    const response = await saveClient(cookie, {
      roles: ['admin'],
      email: 'new@example.com',
      emailVerified: false,
      verified: true,
      identityVerified: true,
      rating: 5,
    });
    assert.equal(response.status, 200);
    assert.equal(response.body.profile.email, user.email);
    assert.equal(response.body.profile.emailVerified, true);
    assert.doesNotMatch(response.text, /identity|rating/);
    assert.deepEqual([...(await User.findById(user.id)).roles], ['client']);
  });

  test('is refused without login and for other roles', async () => {
    const { cookie } = await addUser({ roles: ['student', 'instructor', 'freelancer'] });
    assert.equal((await readClient()).status, 401);
    assert.equal((await saveClient()).status, 401);
    assert.equal((await readClient(cookie)).status, 403);
    assert.equal((await saveClient(cookie)).status, 403);
    assert.equal(await ClientProfile.countDocuments(), 0);
  });

  test('shares the name with the instructor profile, and a new name ends its verification', async () => {
    const { user, cookie } = await addUser({ roles: ['client', 'instructor'] });
    await save(cookie);
    await InstructorProfile.updateOne({ user: user.id }, { verified: true });

    await saveClient(cookie, { fullName: 'Bilal Ahmed' });
    assert.equal((await read(cookie)).body.profile.verified, true);

    await saveClient(cookie, { fullName: 'Another Name' });
    const { profile } = (await read(cookie)).body;
    assert.equal(profile.fullName, 'Another Name');
    assert.equal(profile.verified, false);
    assert.equal(profile.headline, 'Frontend instructor');
  });

  const invalidClient = {
    fullName: ['', 'H', 'x'.repeat(81), { $ne: null }],
    companyName: ['M', 'x'.repeat(81)],
    industry: ['', 'Spying', { $gt: '' }],
    location: ['', 'L', 'x'.repeat(81), ['Lahore']],
    about: ['', 'too short', 'x'.repeat(1001), 5],
  };
  for (const [field, values] of Object.entries(invalidClient)) {
    test(`refuses a wrong ${field} and saves nothing`, async () => {
      const { cookie } = await addClient();
      for (const value of values) {
        const response = await saveClient(cookie, { [field]: value });
        assert.equal(response.status, 400, JSON.stringify(value));
        assert.deepEqual(Object.keys(response.body.fields), [field], JSON.stringify(value));
      }
      assert.equal(await ClientProfile.countDocuments(), 0);
    });
  }
});

describe('student profile', () => {
  const studentForm = (changes = {}) => ({
    fullName: 'Ayesha Khan',
    city: 'Lahore',
    education: 'BS Computer Science',
    about: 'I study computer science and enjoy drawing.',
    teaches: ['Graphic design'],
    learns: ['React', 'Node.js'],
    ...changes,
  });
  const addStudent = (changes) => addUser({ fullName: 'Ayesha Khan', roles: ['student'], ...changes });
  const readStudent = (cookie) => send('get', '/student', cookie);
  const saveStudent = (cookie, changes) => send('put', '/student', cookie).send(studentForm(changes));

  test('starts empty and only offers the interest from sign-up', async () => {
    const { user, cookie } = await addStudent({ mainInterest: 'Web development' });
    const response = await readStudent(cookie);
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.profile, {
      fullName: 'Ayesha Khan',
      photoUrl: null,
      email: user.email,
      mainInterest: 'Web development',
      city: '',
      education: '',
      about: '',
      teaches: [],
      learns: [],
    });
    assert.equal(await StudentProfile.countDocuments(), 0);

    // Saving without it does not add it either.
    assert.deepEqual((await saveStudent(cookie, { learns: [] })).body.profile.learns, []);
  });

  test('is created once and then changed', async () => {
    const { cookie } = await addStudent();
    assert.equal((await saveStudent(cookie)).status, 200);
    const response = await saveStudent(cookie, { city: ' Karachi ', learns: ['  Data   science '], teaches: [] });

    assert.equal(response.body.profile.city, 'Karachi');
    assert.deepEqual(response.body.profile.learns, ['Data science']);
    assert.deepEqual(response.body.profile.teaches, []);
    assert.deepEqual((await readStudent(cookie)).body, response.body);
    assert.equal(await StudentProfile.countDocuments(), 1);
  });

  test('needs only the name', async () => {
    const { cookie } = await addStudent();
    const response = await saveStudent(cookie, { city: '', education: '', about: '', teaches: [], learns: [] });
    assert.equal(response.status, 200);
  });

  test('changes only the profile of the logged-in user', async () => {
    const first = await addStudent();
    const second = await addStudent();
    await saveStudent(second.cookie, { city: 'Multan' });
    await saveStudent(first.cookie, { user: second.user.id, id: second.user.id, _id: second.user.id });
    assert.equal((await readStudent(second.cookie)).body.profile.city, 'Multan');
  });

  test('ignores role, email, verified and the sign-up interest', async () => {
    const { user, cookie } = await addStudent({ mainInterest: 'Web development' });
    const response = await saveStudent(cookie, {
      roles: ['admin'],
      email: 'new@example.com',
      emailVerified: false,
      verified: true,
      mainInterest: 'Something else',
    });
    assert.equal(response.status, 200);
    assert.equal(response.body.profile.email, user.email);

    const stored = await User.findById(user.id);
    assert.deepEqual([...stored.roles], ['student']);
    assert.equal(stored.emailVerified, true);
    assert.equal(stored.mainInterest, 'Web development');
  });

  test('is refused without login and for other roles', async () => {
    const { cookie } = await addUser({ roles: ['client', 'instructor', 'freelancer'] });
    assert.equal((await readStudent()).status, 401);
    assert.equal((await saveStudent()).status, 401);
    assert.equal((await readStudent(cookie)).status, 403);
    assert.equal((await saveStudent(cookie)).status, 403);
    assert.equal(await StudentProfile.countDocuments(), 0);
  });

  const numbered = (length) => Array.from({ length }, (_, index) => `Skill ${index}`);
  test('accepts ten skills in each list', async () => {
    const { cookie } = await addStudent();
    assert.equal((await saveStudent(cookie, { teaches: numbered(10), learns: numbered(10) })).status, 200);
  });

  const wrongTags = [
    'React',
    { $gt: '' },
    ['R'],
    [''],
    ['x'.repeat(41)],
    [5],
    [{ $ne: null }],
    [['React']],
    ['React', ' react '],
    ['Data science', 'data  SCIENCE'],
    numbered(11),
  ];
  const invalidStudent = {
    fullName: ['', 'A', 'x'.repeat(81), { $ne: null }],
    city: ['L', 'x'.repeat(81)],
    education: ['B', 'x'.repeat(81)],
    about: ['too short', 'x'.repeat(1001)],
    teaches: wrongTags,
    learns: wrongTags,
  };
  for (const [field, values] of Object.entries(invalidStudent)) {
    test(`refuses a wrong ${field} and saves nothing`, async () => {
      const { cookie } = await addStudent();
      for (const value of values) {
        const response = await saveStudent(cookie, { [field]: value });
        assert.equal(response.status, 400, JSON.stringify(value));
        assert.deepEqual(Object.keys(response.body.fields), [field], JSON.stringify(value));
      }
      assert.equal(await StudentProfile.countDocuments(), 0);
    });
  }
});

describe('photo', () => {
  for (const format of ['png', 'jpeg']) {
    test(`accepts a ${format} and serves it as a small square JPG`, async () => {
      const { cookie } = await addUser();
      const response = await upload(cookie, await picture(format).toBuffer(), `image/${format}`);
      assert.equal(response.status, 200);
      assert.match(response.body.photoUrl, /^\/files\/[0-9a-f-]{36}\.jpg$/);
      assert.equal((await read(cookie)).body.profile.photoUrl, response.body.photoUrl);

      const file = await request(app).get(`/api${response.body.photoUrl}`);
      assert.equal(file.status, 200);
      assert.equal(file.headers['content-type'], 'image/jpeg');
      assert.equal(file.headers['x-content-type-options'], 'nosniff');
      const { width, height } = await sharp(file.body).metadata();
      assert.deepEqual([width, height], [512, 512]);
    });
  }

  test('removes hidden data such as the place of the photo', async () => {
    const { cookie } = await addUser();
    const original = await picture('jpeg').withExif({ IFD0: { Artist: 'Secret place' } }).toBuffer();
    assert.ok((await sharp(original).metadata()).exif);

    await upload(cookie, original, 'image/jpeg');
    const [name] = await readdir(uploads);
    assert.equal((await sharp(path.join(uploads, name)).metadata()).exif, undefined);
  });

  test('deletes the old photo when a new one is saved', async () => {
    const { cookie } = await addUser();
    const first = await upload(cookie, await picture().toBuffer());
    const second = await upload(cookie, await picture().toBuffer());

    assert.deepEqual(await readdir(uploads), [path.basename(second.body.photoUrl)]);
    assert.equal((await request(app).get(`/api${first.body.photoUrl}`)).status, 404);
  });

  test('leaves one file when two uploads arrive together', async () => {
    const { user, cookie } = await addUser();
    const file = await picture().toBuffer();
    await Promise.all([upload(cookie, file), upload(cookie, file)]);
    assert.deepEqual(await readdir(uploads), [(await User.findById(user.id)).photo]);
  });

  test('refuses other files, also with a false type, and keeps the old photo', async () => {
    const { cookie } = await addUser();
    const { photoUrl } = (await upload(cookie, await picture().toBuffer())).body;

    const files = {
      text: Buffer.from('not a picture'),
      html: Buffer.from('<script>alert(1)</script>'),
      svg: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'),
      gif: await picture('gif').toBuffer(),
      webp: await picture('webp').toBuffer(),
      broken: Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('junk')]),
      empty: Buffer.alloc(0),
    };
    for (const [name, file] of Object.entries(files)) {
      assert.equal((await upload(cookie, file)).status, 400, name);
    }
    assert.equal((await upload(cookie, files.gif, 'image/gif')).status, 400);
    assert.equal((await send('put', '/photo', cookie).send({ photo: 'x' })).status, 400);

    assert.deepEqual(await readdir(uploads), [path.basename(photoUrl)]);
    assert.equal((await read(cookie)).body.profile.photoUrl, photoUrl);
  });

  test('refuses a file over 2 MB', async () => {
    const { cookie } = await addUser();
    const response = await upload(cookie, Buffer.alloc(2 * 1024 * 1024 + 1, 1));
    assert.equal(response.status, 413);
    assert.match(response.body.message, /2 MB/);
    assert.deepEqual(await readdir(uploads), []);
  });

  test('is refused without login and shared by every role', async () => {
    const file = await picture().toBuffer();
    assert.equal((await upload(undefined, file)).status, 401);
    const { cookie } = await addUser({ roles: ['student'] });
    assert.equal((await upload(cookie, file)).status, 200);
  });

  test('has a limit on the number of uploads', async () => {
    const { cookie } = await addUser();
    const limited = request(createApp({ photoLimit: 2 }));
    const statuses = [];
    for (let i = 0; i < 3; i += 1) {
      statuses.push((await upload(cookie, Buffer.from('x'), 'image/png', limited)).status);
    }
    assert.deepEqual(statuses, [400, 400, 429]);
  });
});

test('serves nothing outside the uploads folder', async () => {
  for (const name of ['..%2Fpackage.json', '%2e%2e/package.json', '.env', '']) {
    assert.equal((await request(app).get(`/api/files/${name}`)).status >= 400, true, name);
  }
});
