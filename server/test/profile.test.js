import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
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
import FreelancerProfile from '../src/models/FreelancerProfile.js';
import InstructorProfile from '../src/models/InstructorProfile.js';
import PortfolioItem from '../src/models/PortfolioItem.js';
import Proof from '../src/models/Proof.js';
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
const PROFILES = [InstructorProfile, ClientProfile, StudentProfile, FreelancerProfile, Proof, PortfolioItem];

let database;
let app;
let uploads;
let proofs;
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
  proofs = `${uploads}-private`;
  await mkdir(proofs);
  process.env.UPLOADS_DIR = uploads;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await Promise.all([User, ...PROFILES].map((model) => model.init()));
  app = createApp({ photoLimit: 1000, proofLimit: 1000, coverLimit: 1000 });
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
  for (const folder of [uploads, proofs]) if (folder) await rm(folder, { recursive: true, force: true });
});

beforeEach(async () => {
  await Promise.all([User, ...PROFILES].map((model) => model.deleteMany({})));
  for (const folder of [uploads, proofs]) {
    for (const name of await readdir(folder)) await rm(path.join(folder, name));
  }
});

describe('weekly hours of an instructor', () => {
  const saveHours = (cookie, hours) => send('put', '/instructor/hours', cookie).send({ hours });
  const on = (day, from = '18:00', to = '20:00') => ({ day, from, to });

  test('are saved from Monday to Sunday and leave the rest alone', async () => {
    const { cookie } = await addUser();
    await save(cookie);
    const hours = [on('sunday', '09:30', '23:59'), { ...on('monday'), extra: 1 }];
    const { profile } = (await saveHours(cookie, hours).expect(200)).body;
    assert.deepEqual(profile.hours, [on('monday'), on('sunday', '09:30', '23:59')]);
    assert.equal(profile.headline, 'Frontend instructor');
    // The other tabs do not delete them.
    assert.equal((await save(cookie)).body.profile.hours.length, 2);
    assert.deepEqual((await saveHours(cookie, []).expect(200)).body.profile.hours, []);
  });

  test('must be real times, each day once', async () => {
    const { cookie } = await addUser();
    const bad = await saveHours(cookie, [on('monday'), on('friday', '20:00', '20:00'), on('sunday', '24:00', '')]);
    assert.equal(bad.status, 400);
    assert.deepEqual(Object.keys(bad.body.fields), ['friday', 'sunday']);
    for (const wrong of [undefined, 'monday', {}, [null], [on('Monday')], [on('someday')], [on('monday'), on('monday')]]) {
      assert.equal((await saveHours(cookie, wrong)).status, 400);
    }
    for (const from of [{ $gt: '' }, 900, '9:00']) assert.equal((await saveHours(cookie, [on('monday', from)])).status, 400);
    assert.deepEqual((await read(cookie)).body.profile.hours, []);
  });

  test('can be changed only by instructors', async () => {
    const { cookie } = await addUser({ roles: ['student'] });
    assert.equal((await saveHours(cookie, [])).status, 403);
    assert.equal((await saveHours(null, [])).status, 401);
  });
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
      qualifications: [],
      experience: [],
      skills: [],
      hours: [],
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

describe('instructor background', () => {
  const YEAR = new Date().getFullYear();
  const degree = { title: 'BS Computer Science', institution: 'University of the Punjab', year: 2018 };
  const diploma = { title: 'Teaching diploma', institution: 'Open University', year: 2020 };
  const background = (changes = {}) => ({
    qualifications: [degree, diploma],
    experience: [{ role: 'Frontend developer', startYear: 2019, endYear: null }],
    skills: ['React', 'CSS'],
    ...changes,
  });
  const saveBackground = (cookie, changes) =>
    send('put', '/instructor/background', cookie).send(background(changes));
  const proofUrl = (id) => `/instructor/qualifications/${id}/proof`;
  const uploadProof = (cookie, id, file = pdf, type = 'application/pdf', client) =>
    send('put', proofUrl(id), cookie, client).set('Content-Type', type).send(file);
  const openProof = (cookie, id) => send('get', proofUrl(id), cookie).buffer(true);
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');

  // An instructor with saved qualifications. ids: the ids of those.
  async function addInstructor() {
    const added = await addUser();
    const { profile } = (await saveBackground(added.cookie)).body;
    return { ...added, ids: profile.qualifications.map(({ id }) => id) };
  }

  test('is saved before and apart from the rest of the profile', async () => {
    const { cookie } = await addUser();
    const response = await saveBackground(cookie);
    assert.equal(response.status, 200);

    const { profile } = response.body;
    assert.deepEqual(
      profile.qualifications.map(({ id, ...item }) => item),
      [{ ...degree, proof: null }, { ...diploma, proof: null }],
    );
    assert.equal(profile.experience[0].endYear, null);
    assert.deepEqual(profile.skills, ['React', 'CSS']);
    assert.equal(profile.headline, '');

    await save(cookie);
    const after = (await read(cookie)).body.profile;
    assert.equal(after.headline, 'Frontend instructor');
    assert.deepEqual(after.qualifications, profile.qualifications);
    assert.equal(await InstructorProfile.countDocuments(), 1);
  });

  test('can be changed and emptied', async () => {
    const { cookie, ids } = await addInstructor();
    const changed = await saveBackground(cookie, {
      qualifications: [{ ...diploma, id: ids[1], year: 2021 }],
      experience: [{ role: ' Teacher ', startYear: 2015, endYear: 2015 }],
    });
    assert.deepEqual(changed.body.profile.qualifications, [
      { ...diploma, id: ids[1], year: 2021, proof: null },
    ]);
    assert.equal(changed.body.profile.experience[0].role, 'Teacher');

    const emptied = await saveBackground(cookie, { qualifications: [], experience: [], skills: [] });
    assert.equal(emptied.status, 200);
    assert.deepEqual(emptied.body.profile.qualifications, []);
  });

  test('ignores a claimed proof, verified and ids that are not its own', async () => {
    const other = await addInstructor();
    await uploadProof(other.cookie, other.ids[0]);

    const { cookie } = await addUser();
    const claimed = { id: other.ids[0], proof: 'pdf', verified: true };
    const response = await saveBackground(cookie, {
      qualifications: [{ ...degree, ...claimed }],
      verified: true,
    });
    assert.equal(response.status, 200);
    const [item] = response.body.profile.qualifications;
    assert.notEqual(item.id, other.ids[0]);
    assert.equal(item.proof, null);
    assert.equal(response.body.profile.verified, false);
    assert.equal((await openProof(cookie, item.id)).status, 404);
  });

  test('gives one id to only one entry', async () => {
    const { cookie, ids } = await addInstructor();
    const qualifications = [{ ...degree, id: ids[0] }, { ...diploma, id: ids[0] }];
    const saved = (await saveBackground(cookie, { qualifications })).body.profile.qualifications;
    assert.equal(saved[0].id, ids[0]);
    assert.notEqual(saved[1].id, ids[0]);
  });

  const numbered = (length, item) => Array.from({ length }, (_, index) => ({ ...item, ...{ year: 2000 + index } }));
  const role = (startYear, endYear) => [{ role: 'Teacher', startYear, endYear }];
  const wrong = {
    qualifications: [
      undefined,
      null,
      'BS',
      { 0: degree },
      ['BS'],
      [null],
      [{ ...degree, title: 'B' }],
      [{ ...degree, title: { $ne: null } }],
      [{ ...degree, title: 'x'.repeat(101) }],
      [{ ...degree, institution: '' }],
      [{ ...degree, year: '2018' }],
      [{ ...degree, year: 2018.5 }],
      [{ ...degree, year: 1949 }],
      [{ ...degree, year: YEAR + 1 }],
      [degree, { ...degree, title: 'bs computer SCIENCE' }],
      numbered(11, degree),
    ],
    experience: [
      undefined,
      role(undefined, null),
      role(2019, 2018),
      role(2019, YEAR + 1),
      role(YEAR + 1, null),
      role(2019, 'present'),
      [{ role: '', startYear: 2019, endYear: null }],
      [...role(2019, null), ...role(2019, null)],
    ],
    skills: [undefined, 'React', ['React', 'react'], ['x'], ['x'.repeat(41)]],
  };
  for (const [field, values] of Object.entries(wrong)) {
    test(`refuses wrong ${field} and saves nothing`, async () => {
      const { cookie } = await addUser();
      for (const value of values) {
        const response = await saveBackground(cookie, { [field]: value });
        assert.equal(response.status, 400, JSON.stringify(value));
        assert.deepEqual(Object.keys(response.body.fields), [field], JSON.stringify(value));
      }
      assert.equal(await InstructorProfile.countDocuments(), 0);
    });
  }

  test('is refused without login and for other roles', async () => {
    const { ids } = await addInstructor();
    const { cookie } = await addUser({ roles: ['student', 'client', 'freelancer'] });
    for (const [who, status] of [[undefined, 401], [cookie, 403]]) {
      assert.equal((await saveBackground(who)).status, status);
      assert.equal((await uploadProof(who, ids[0])).status, status);
      assert.equal((await openProof(who, ids[0])).status, status);
      assert.equal((await send('delete', proofUrl(ids[0]), who)).status, status);
    }
    assert.deepEqual(await readdir(proofs), []);
  });

  describe('proof', () => {
    test('is a PDF that its owner can download, with safe headers', async () => {
      const { cookie, ids } = await addInstructor();
      const response = await uploadProof(cookie, ids[0]);
      assert.equal(response.status, 200);
      assert.deepEqual(response.body, { proof: 'pdf' });

      const { profile } = (await read(cookie)).body;
      assert.deepEqual(profile.qualifications.map(({ proof }) => proof), ['pdf', null]);

      const file = await openProof(cookie, ids[0]);
      assert.equal(file.status, 200);
      assert.deepEqual(file.body, pdf);
      assert.equal(file.headers['content-type'], 'application/pdf');
      assert.equal(file.headers['content-disposition'], 'attachment; filename="proof.pdf"');
      assert.equal(file.headers['x-content-type-options'], 'nosniff');
      assert.equal(file.headers['cache-control'], 'private, no-store');
    });

    test('can be a JPG, which keeps its shape and loses hidden data', async () => {
      const { cookie, ids } = await addInstructor();
      const original = await picture('jpeg').withExif({ IFD0: { Artist: 'Secret place' } }).toBuffer();
      assert.deepEqual((await uploadProof(cookie, ids[0], original, 'image/jpeg')).body, { proof: 'jpg' });

      const file = await openProof(cookie, ids[0]);
      assert.equal(file.headers['content-type'], 'image/jpeg');
      const { width, height, exif } = await sharp(file.body).metadata();
      assert.deepEqual([width, height, exif], [900, 600, undefined]);
    });

    test('is closed to every other instructor and has no public address', async () => {
      const owner = await addInstructor();
      await uploadProof(owner.cookie, owner.ids[0]);
      const other = await addInstructor();

      assert.equal((await openProof(other.cookie, owner.ids[0])).status, 404);
      assert.equal((await uploadProof(other.cookie, owner.ids[0])).status, 404);
      await send('delete', proofUrl(owner.ids[0]), other.cookie);

      const [name] = await readdir(proofs);
      for (const url of [name, `..%2F${path.basename(proofs)}%2F${name}`, `../${path.basename(proofs)}/${name}`]) {
        assert.equal((await request(app).get(`/api/files/${url}`)).status >= 400, true, url);
      }
      assert.doesNotMatch((await read(owner.cookie)).text, new RegExp(name));
      assert.equal((await openProof(owner.cookie, owner.ids[0])).status, 200);
    });

    test('is replaced and removed together with its file', async () => {
      const { cookie, ids } = await addInstructor();
      await uploadProof(cookie, ids[0]);
      const [first] = await readdir(proofs);
      await uploadProof(cookie, ids[0], await picture('jpeg').toBuffer(), 'image/jpeg');
      const files = await readdir(proofs);
      assert.equal(files.length, 1);
      assert.notEqual(files[0], first);

      assert.deepEqual((await send('delete', proofUrl(ids[0]), cookie)).body, { proof: null });
      assert.deepEqual(await readdir(proofs), []);
      assert.equal((await openProof(cookie, ids[0])).status, 404);
    });

    test('stays when its qualification is edited and goes when it is removed', async () => {
      const { cookie, ids } = await addInstructor();
      await uploadProof(cookie, ids[0]);
      await uploadProof(cookie, ids[1]);

      const kept = { ...diploma, id: ids[1], title: 'Another title' };
      const response = await saveBackground(cookie, { qualifications: [kept] });
      assert.equal(response.body.profile.qualifications[0].proof, 'pdf');
      assert.equal((await openProof(cookie, ids[0])).status, 404);
      assert.equal((await openProof(cookie, ids[1])).status, 200);
      assert.equal((await readdir(proofs)).length, 1);
      assert.equal(await Proof.countDocuments(), 1);
    });

    test('leaves one file when two uploads arrive together', async () => {
      const { cookie, ids } = await addInstructor();
      const answers = await Promise.all([uploadProof(cookie, ids[0]), uploadProof(cookie, ids[0])]);
      assert.deepEqual(answers.map(({ status }) => status), [200, 200]);
      assert.deepEqual(await readdir(proofs), [(await Proof.findOne()).file]);
    });

    test('refuses other content, also with a false type', async () => {
      const { cookie, ids } = await addInstructor();
      const files = {
        text: Buffer.from('not a certificate'),
        html: Buffer.from('<script>alert(1)</script>%PDF-1.4 %%EOF'),
        cutPdf: Buffer.from('%PDF-1.4\n1 0 obj'),
        png: await picture('png').toBuffer(),
        brokenJpg: Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from('junk')]),
        empty: Buffer.alloc(0),
      };
      for (const [name, file] of Object.entries(files)) {
        assert.equal((await uploadProof(cookie, ids[0], file)).status, 400, name);
      }
      assert.equal((await uploadProof(cookie, ids[0], files.png, 'image/png')).status, 400);
      assert.deepEqual(await readdir(proofs), []);
    });

    test('refuses a file over 5 MB', async () => {
      const { cookie, ids } = await addInstructor();
      const response = await uploadProof(cookie, ids[0], Buffer.alloc(5 * 1024 * 1024 + 1, 1));
      assert.equal(response.status, 413);
      assert.match(response.body.message, /5 MB/);
    });

    test('needs a saved qualification', async () => {
      const { cookie } = await addInstructor();
      for (const id of ['unknown', String(new mongoose.Types.ObjectId())]) {
        assert.equal((await uploadProof(cookie, id)).status, 404, id);
        assert.equal((await openProof(cookie, id)).status, 404, id);
      }
      assert.deepEqual(await readdir(proofs), []);
    });

    test('has a limit on the number of uploads', async () => {
      const { cookie, ids } = await addInstructor();
      const limited = request(createApp({ proofLimit: 1 }));
      assert.equal((await uploadProof(cookie, ids[0], pdf, 'application/pdf', limited)).status, 200);
      assert.equal((await uploadProof(cookie, ids[0], pdf, 'application/pdf', limited)).status, 429);
    });
  });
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

describe('freelancer profile', () => {
  const freelancerForm = (changes = {}) => ({
    fullName: 'Usman Ali',
    title: 'React developer',
    overview: 'I build fast websites for small companies.',
    hourlyRate: 2000,
    availability: '30 hours a week',
    city: 'Lahore',
    language: 'English and Urdu',
    ...changes,
  });
  const addFreelancer = (changes) => addUser({ fullName: 'Usman Ali', roles: ['freelancer'], ...changes });
  const readFreelancer = (cookie) => send('get', '/freelancer', cookie);
  const saveFreelancer = (cookie, changes) => send('put', '/freelancer', cookie).send(freelancerForm(changes));

  test('starts empty and does not send the email', async () => {
    const { cookie } = await addFreelancer();
    const response = await readFreelancer(cookie);
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.profile, {
      fullName: 'Usman Ali',
      photoUrl: null,
      title: '',
      overview: '',
      hourlyRate: null,
      availability: '',
      city: '',
      language: '',
      skills: [],
      experience: [],
      portfolio: [],
    });
  });

  test('is created once and then changed', async () => {
    const { cookie } = await addFreelancer();
    assert.equal((await saveFreelancer(cookie)).status, 200);
    const response = await saveFreelancer(cookie, { title: ' Node.js developer ', hourlyRate: 2500 });

    assert.equal(response.body.profile.title, 'Node.js developer');
    assert.equal(response.body.profile.hourlyRate, 2500);
    assert.deepEqual((await readFreelancer(cookie)).body, response.body);
    assert.equal(await FreelancerProfile.countDocuments(), 1);
  });

  test('accepts the lowest and the highest rate', async () => {
    const { cookie } = await addFreelancer();
    for (const hourlyRate of [100, 50000]) {
      assert.equal((await saveFreelancer(cookie, { hourlyRate })).status, 200, hourlyRate);
    }
  });

  test('changes only the profile of the logged-in user', async () => {
    const first = await addFreelancer();
    const second = await addFreelancer();
    await saveFreelancer(second.cookie, { city: 'Multan' });
    await saveFreelancer(first.cookie, { user: second.user.id, id: second.user.id, _id: second.user.id });
    assert.equal((await readFreelancer(second.cookie)).body.profile.city, 'Multan');
  });

  test('ignores role, email, verified and a rating', async () => {
    const { user, cookie } = await addFreelancer();
    const response = await saveFreelancer(cookie, {
      roles: ['admin'],
      email: 'new@example.com',
      verified: true,
      identityVerified: true,
      rating: 5,
    });
    assert.equal(response.status, 200);
    assert.doesNotMatch(response.text, /verified|rating|email/i);

    const stored = await User.findById(user.id);
    assert.deepEqual([...stored.roles], ['freelancer']);
    assert.equal(stored.email, user.email);
  });

  test('is refused without login and for other roles', async () => {
    const { cookie } = await addUser({ roles: ['student', 'client', 'instructor'] });
    assert.equal((await readFreelancer()).status, 401);
    assert.equal((await saveFreelancer()).status, 401);
    assert.equal((await readFreelancer(cookie)).status, 403);
    assert.equal((await saveFreelancer(cookie)).status, 403);
    assert.equal(await FreelancerProfile.countDocuments(), 0);
  });

  const invalidFreelancer = {
    fullName: ['', 'U', 'x'.repeat(81), { $ne: null }],
    title: ['', 'ab', 'x'.repeat(81), ['React']],
    overview: ['', 'too short', 'x'.repeat(1001), 5],
    hourlyRate: [undefined, null, '', '2000', 0, -5, 99, 50001, 2000.5, [2000], { $gt: 0 }],
    availability: ['', '35 hours a week', { $gt: '' }],
    city: ['', 'L', 'x'.repeat(81)],
    language: ['', 'Klingon'],
  };
  for (const [field, values] of Object.entries(invalidFreelancer)) {
    test(`refuses a wrong ${field} and saves nothing`, async () => {
      const { cookie } = await addFreelancer();
      for (const value of values) {
        const response = await saveFreelancer(cookie, { [field]: value });
        assert.equal(response.status, 400, JSON.stringify(value));
        assert.deepEqual(Object.keys(response.body.fields), [field], JSON.stringify(value));
      }
      assert.equal(await FreelancerProfile.countDocuments(), 0);
    });
  }
});

describe('freelancer work', () => {
  const addFreelancer = () => addUser({ roles: ['freelancer'] });
  const portfolioOf = async (cookie) => (await send('get', '/freelancer', cookie)).body.profile.portfolio;
  const job = { role: 'Frontend developer', startYear: 2022, endYear: null };
  const saveWork = (cookie, changes) =>
    send('put', '/freelancer/background', cookie).send({ skills: ['React'], experience: [job], ...changes });
  const project = (changes = {}) => ({
    title: 'Grocery store',
    description: 'An online shop for a small grocery store.',
    link: 'https://example.com/grocery',
    skills: ['React', 'Node.js'],
    ...changes,
  });
  const itemUrl = (id) => `/freelancer/portfolio/${id}`;
  const addItem = (cookie, changes) => send('post', '/freelancer/portfolio', cookie).send(project(changes));
  const changeItem = (cookie, id, changes) => send('put', itemUrl(id), cookie).send(project(changes));
  const uploadCover = (cookie, id, file, type = 'image/png', client) =>
    send('put', `${itemUrl(id)}/cover`, cookie, client).set('Content-Type', type).send(file);

  // A freelancer with one project. id: the id of the project.
  async function addWithItem() {
    const added = await addFreelancer();
    return { ...added, id: (await addItem(added.cookie)).body.item.id };
  }

  test('skills and experience are saved apart from the rest of the profile', async () => {
    const { cookie } = await addFreelancer();
    const response = await saveWork(cookie);
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.profile.skills, ['React']);
    assert.deepEqual(response.body.profile.experience.map(({ id, ...item }) => item), [job]);
    assert.equal(response.body.profile.title, '');
    assert.deepEqual((await saveWork(cookie, { skills: [], experience: [] })).body.profile.skills, []);
    assert.equal(await FreelancerProfile.countDocuments(), 1);
  });

  test('wrong or missing skills and experience are refused', async () => {
    const { cookie } = await addFreelancer();
    const wrong = {
      skills: [undefined, 'React', ['React', 'react'], ['x']],
      experience: [undefined, 'job', [{ ...job, startYear: 2023, endYear: 2022 }], [job, job]],
    };
    for (const [field, values] of Object.entries(wrong)) {
      for (const value of values) {
        const response = await saveWork(cookie, { [field]: value });
        assert.equal(response.status, 400, JSON.stringify(value));
        assert.deepEqual(Object.keys(response.body.fields), [field], JSON.stringify(value));
      }
    }
    assert.equal(await FreelancerProfile.countDocuments(), 0);
  });

  test('a project is added, changed and deleted', async () => {
    const { cookie } = await addFreelancer();
    const added = await addItem(cookie);
    assert.equal(added.status, 201);
    const { id, ...item } = added.body.item;
    assert.deepEqual(item, { ...project(), coverUrl: null });

    const second = (await addItem(cookie, { title: ' Travel blog ', link: '', skills: [] })).body.item;
    assert.deepEqual((await portfolioOf(cookie)).map(({ title }) => title), ['Travel blog', 'Grocery store']);

    const changed = await changeItem(cookie, id, { title: 'Clinic booking' });
    assert.equal(changed.body.item.title, 'Clinic booking');
    assert.equal(changed.body.item.id, id);

    assert.equal((await send('delete', itemUrl(id), cookie)).status, 200);
    assert.deepEqual(await portfolioOf(cookie), [second]);
    assert.equal((await send('delete', itemUrl(id), cookie)).status, 404);
  });

  test('a project of someone else cannot be changed or deleted', async () => {
    const owner = await addWithItem();
    await uploadCover(owner.cookie, owner.id, await picture().toBuffer());
    const before = await portfolioOf(owner.cookie);

    const other = await addFreelancer();
    assert.equal((await changeItem(other.cookie, owner.id, { title: 'Stolen' })).status, 404);
    assert.equal((await uploadCover(other.cookie, owner.id, await picture().toBuffer())).status, 404);
    assert.equal((await send('delete', `${itemUrl(owner.id)}/cover`, other.cookie)).status, 404);
    assert.equal((await send('delete', itemUrl(owner.id), other.cookie)).status, 404);
    assert.equal((await changeItem(other.cookie, 'unknown')).status, 404);

    assert.deepEqual(await portfolioOf(owner.cookie), before);
    assert.deepEqual(await portfolioOf(other.cookie), []);
    assert.equal((await readdir(uploads)).length, 1);
  });

  test('a claimed owner, id or cover is ignored', async () => {
    const other = await addFreelancer();
    const { cookie } = await addFreelancer();
    const claimed = { user: other.user.id, _id: other.user.id, cover: '../secret.txt', coverUrl: '/files/x.jpg' };
    const { item } = (await addItem(cookie, claimed)).body;
    assert.notEqual(item.id, other.user.id);
    assert.equal(item.coverUrl, null);
    assert.equal((await changeItem(cookie, item.id, claimed)).body.item.coverUrl, null);
    assert.equal((await portfolioOf(cookie)).length, 1);
    assert.deepEqual(await portfolioOf(other.cookie), []);
  });

  test('a cover is shown, replaced and deleted with its project', async () => {
    const { cookie, id } = await addWithItem();
    const first = await uploadCover(cookie, id, await picture().toBuffer());
    assert.equal(first.status, 200);
    const file = await request(app).get(`/api${first.body.coverUrl}`);
    const { width, height, format } = await sharp(file.body).metadata();
    assert.deepEqual([width, height, format], [960, 540, 'jpeg']);

    // Changing the text keeps the cover.
    assert.equal((await changeItem(cookie, id)).body.item.coverUrl, first.body.coverUrl);

    const second = await uploadCover(cookie, id, await picture('jpeg').toBuffer(), 'image/jpeg');
    assert.deepEqual(await readdir(uploads), [path.basename(second.body.coverUrl)]);
    assert.equal((await portfolioOf(cookie))[0].coverUrl, second.body.coverUrl);

    assert.deepEqual((await send('delete', `${itemUrl(id)}/cover`, cookie)).body, { coverUrl: null });
    assert.deepEqual(await readdir(uploads), []);

    await uploadCover(cookie, id, await picture().toBuffer());
    await send('delete', itemUrl(id), cookie);
    assert.deepEqual(await readdir(uploads), []);
  });

  test('other files are refused as a cover', async () => {
    const { cookie, id } = await addWithItem();
    for (const file of [Buffer.from('not a picture'), await picture('gif').toBuffer(), Buffer.alloc(0)]) {
      assert.equal((await uploadCover(cookie, id, file)).status, 400);
    }
    assert.equal((await uploadCover(cookie, id, Buffer.alloc(2 * 1024 * 1024 + 1, 1))).status, 413);
    assert.deepEqual(await readdir(uploads), []);
  });

  test('covers have a limit on the number of uploads', async () => {
    const { cookie, id } = await addWithItem();
    const limited = request(createApp({ coverLimit: 1 }));
    assert.equal((await uploadCover(cookie, id, Buffer.from('x'), 'image/png', limited)).status, 400);
    assert.equal((await uploadCover(cookie, id, Buffer.from('x'), 'image/png', limited)).status, 429);
  });

  test('there can be twelve projects', async () => {
    const { cookie } = await addFreelancer();
    for (let i = 0; i < 12; i += 1) assert.equal((await addItem(cookie)).status, 201);
    assert.equal((await addItem(cookie)).status, 409);
    assert.equal(await PortfolioItem.countDocuments(), 12);
  });

  const wrongItem = {
    title: ['', 'x', 'x'.repeat(81), { $ne: null }],
    description: ['', 'too short', 'x'.repeat(501), 5],
    link: ['example.com', 'javascript:alert(1)', 'ftp://example.com', 'https://localhost'],
    skills: ['React', ['React', 'react'], ['x'], Array.from({ length: 11 }, (_, i) => `Skill ${i}`)],
  };
  for (const [field, values] of Object.entries(wrongItem)) {
    test(`refuses a project with a wrong ${field}`, async () => {
      const { cookie, id } = await addWithItem();
      const before = await portfolioOf(cookie);
      for (const value of values) {
        for (const response of [
          await addItem(cookie, { [field]: value }),
          await changeItem(cookie, id, { [field]: value }),
        ]) {
          assert.equal(response.status, 400, JSON.stringify(value));
          assert.deepEqual(Object.keys(response.body.fields), [field], JSON.stringify(value));
        }
      }
      assert.deepEqual(await portfolioOf(cookie), before);
    });
  }

  test('everything is refused without login and for other roles', async () => {
    const { id } = await addWithItem();
    const { cookie } = await addUser({ roles: ['student', 'client', 'instructor'] });
    for (const [who, status] of [[undefined, 401], [cookie, 403]]) {
      assert.equal((await saveWork(who)).status, status);
      assert.equal((await addItem(who)).status, status);
      assert.equal((await changeItem(who, id)).status, status);
      assert.equal((await uploadCover(who, id, Buffer.from('x'))).status, status);
      assert.equal((await send('delete', `${itemUrl(id)}/cover`, who)).status, status);
      assert.equal((await send('delete', itemUrl(id), who)).status, status);
    }
    assert.equal(await PortfolioItem.countDocuments(), 1);
  });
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
