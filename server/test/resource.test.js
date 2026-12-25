import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Course from '../src/models/Course.js';
import User from '../src/models/User.js';

const SECRET = 'test-only-secret-with-more-than-32-characters';
const UNKNOWN_ID = 'a'.repeat(24);
const MB = 1024 * 1024;
const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');

// Builds a real ZIP without compression. change(end, list) may damage the last parts.
function zip(names, { comment = '', change = () => {} } = {}) {
  const files = [];
  const lines = [];
  let start = 0;
  for (const name of names) {
    const bytes = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(bytes.length, 26);
    const line = Buffer.alloc(46);
    line.writeUInt32LE(0x02014b50, 0);
    line.writeUInt16LE(bytes.length, 28);
    line.writeUInt32LE(start, 42);
    files.push(local, bytes);
    lines.push(line, bytes);
    start += 30 + bytes.length;
  }
  const list = Buffer.concat(lines);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(names.length, 8);
  end.writeUInt16LE(names.length, 10);
  end.writeUInt32LE(list.length, 12);
  end.writeUInt32LE(start, 16);
  end.writeUInt16LE(comment.length, 20);
  change(end, list);
  return Buffer.concat([...files, list, end, Buffer.from(comment)]);
}
const DOCX = zip(['[Content_Types].xml', 'word/document.xml']);
const PPTX = zip(['[Content_Types].xml', 'ppt/presentation.xml']);
const ZIP = zip(['code/index.js', 'نوٹس.txt'], { comment: 'made for a test' });

let database;
let app;
let uploads;
let folder;
let instructor;
let courseId;
let count = 0;

async function addUser(roles = ['instructor']) {
  count += 1;
  const user = await User.create({
    fullName: 'Bilal Ahmed',
    email: `user${count}@example.com`,
    passwordHash: 'not-used-here',
    roles,
    termsAcceptedAt: new Date(),
    emailVerified: true,
  });
  return { user, cookie: `session=${jwt.sign({}, SECRET, { subject: user.id, expiresIn: 60 })}` };
}
const addCourse = async (user) =>
  (await Course.create({ instructor: user._id, title: 'TypeScript basics', category: UNKNOWN_ID, level: 'Beginner' })).id;
const send = (method, url, cookie = instructor.cookie, id = courseId, client = request(app)) => {
  const call = client[method](`/api/instructor/courses/${id}${url}`);
  return cookie ? call.set('Cookie', cookie) : call;
};
const upload = (file, name, { cookie, id, type = 'application/octet-stream', client } = {}) =>
  send('post', '/resources', cookie, id, client)
    .set('Content-Type', type)
    .set('X-File-Name', encodeURIComponent(name))
    .send(file);
const uploaded = async (file = PDF, name = 'notes.pdf') => (await upload(file, name)).body.resources.at(-1);
const details = (changes) => ({ title: 'New title', section: null, allowDownload: false, ...changes });
const change = (id, changes, cookie) => send('put', `/resources/${id}`, cookie).send(details(changes));
const remove = (id, cookie) => send('delete', `/resources/${id}`, cookie);
const download = (id, cookie) => send('get', `/resources/${id}/file`, cookie).responseType('blob');
const saved = async () => (await Course.findById(courseId)).resources;

before(async () => {
  process.env.JWT_SECRET = SECRET;
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  uploads = await mkdtemp(path.join(tmpdir(), 'aelp-uploads-'));
  folder = `${uploads}-private`;
  await mkdir(folder);
  process.env.UPLOADS_DIR = uploads;
  app = createApp({ resourceLimit: 1000 });
});

after(async () => {
  await mongoose.disconnect();
  await database?.stop();
  for (const name of [uploads, folder]) if (name) await rm(name, { recursive: true, force: true });
});

beforeEach(async () => {
  await Promise.all([User, Course].map((model) => model.deleteMany({})));
  for (const name of await readdir(folder)) await rm(path.join(folder, name));
  instructor = await addUser();
  courseId = await addCourse(instructor.user);
});

describe('course files', () => {
  test('of every type are saved privately, listed and downloaded unchanged', async () => {
    const files = { 'Notes.PDF': PDF, 'plan.docx': DOCX, 'slides.pptx': PPTX, 'code.zip': ZIP };
    for (const [name, file] of Object.entries(files)) {
      const response = await upload(file, name);
      assert.equal(response.status, 201, name);
      const { id, ...view } = response.body.resources.at(-1);
      const [title, type] = name.split('.');
      assert.deepEqual(view, {
        title,
        name: `${title}.${type.toLowerCase()}`,
        type: type.toLowerCase(),
        size: file.length,
        section: null,
        allowDownload: true,
      });

      const answer = await download(id);
      assert.equal(answer.status, 200);
      assert.deepEqual(answer.body, file);
      assert.match(answer.headers['content-disposition'], /^attachment; filename=/);
      assert.equal(answer.headers['x-content-type-options'], 'nosniff');
      assert.equal(answer.headers['cache-control'], 'private, no-store');
      assert.equal(answer.headers['content-length'], String(file.length));
    }
    const list = (await send('get', '')).body.course.resources;
    assert.deepEqual(list.map(({ type }) => type), ['pdf', 'docx', 'pptx', 'zip']);
    assert.equal(JSON.stringify(list).includes((await saved())[0].file), false);

    // The public address does not have them.
    const [file] = await readdir(folder);
    assert.equal((await request(app).get(`/api/files/${file}`)).status, 404);
    assert.deepEqual(await readdir(uploads), []);
  });

  test('keep an Urdu name, and lose dangerous signs in a name', async () => {
    const urdu = await uploaded(PDF, 'سبق نمبر ۱.pdf');
    assert.equal(urdu.name, 'سبق نمبر ۱.pdf');
    const header = (await download(urdu.id)).headers['content-disposition'];
    assert.ok(header.includes(`filename*=UTF-8''${encodeURIComponent('سبق نمبر ۱.pdf')}`), header);

    const names = {
      '..\\..\\a/b"\r\nSet-Cookie: x=1.pdf': '....abSet-Cookie x=1.pdf',
      'safe\u202Efdp.pdf': 'safefdp.pdf',
      '.pdf': 'file.pdf',
    };
    for (const [name, clean] of Object.entries(names)) {
      const resource = await uploaded(PDF, name);
      assert.equal(resource.name, clean);
      const { headers } = await download(resource.id);
      assert.equal(headers['set-cookie'], undefined);
    }
    // 200 emoji: cut to whole ones.
    assert.equal((await uploaded(PDF, `${'😀'.repeat(200)}.pdf`)).name, `${'😀'.repeat(120)}.pdf`);
    for (const { name } of await saved()) assert.doesNotMatch(name, /[\r\n"/\\]/);
  });

  test('are refused when the content does not fit the name', async () => {
    const wrong = [
      [PDF, 'notes.docx'],
      [ZIP, 'notes.docx'],
      [DOCX, 'slides.pptx'],
      [ZIP, 'notes.pdf'],
      [PDF, 'code.zip'],
      [Buffer.from('not a file'), 'code.zip'],
      [PDF.subarray(0, 20), 'cut.pdf'],
      [ZIP.subarray(0, -30), 'cut.zip'],
      [zip([]), 'empty.zip'],
      // Numbers in the ZIP that point outside of it, or that promise more than there is.
      [zip(['a.txt'], { change: (end) => end.writeUInt32LE(0xfffffff0, 16) }), 'start.zip'],
      [zip(['a.txt'], { change: (end) => end.writeUInt32LE(0xffffffff, 12) }), 'length.zip'],
      [zip(['a.txt'], { change: (end) => end.writeUInt16LE(5000, 10) }), 'count.zip'],
      [zip(['a.txt'], { change: (end, list) => list.writeUInt16LE(60000, 28) }), 'name.zip'],
      [zip(['a.txt'], { change: (end, list) => list.writeUInt32LE(7, 42) }), 'file.zip'],
    ];
    for (const [file, name] of wrong) {
      const response = await upload(file, name);
      assert.equal(response.status, 400, name);
      assert.match(response.body.message, /not a working/, name);
    }
    for (const name of ['virus.exe', 'notes', 'photo.jpg', 'notes.pdf.exe', '']) {
      assert.equal((await upload(PDF, name)).status, 400, name);
    }
    assert.equal((await send('post', '/resources').set('Content-Type', 'application/octet-stream').set('X-File-Name', '%E0%A4%A.pdf').send(PDF)).status, 400);
    assert.equal((await upload(PDF, 'notes.pdf', { type: 'application/pdf' })).status, 415);
    assert.equal((await upload(Buffer.alloc(0), 'notes.pdf')).status, 400);
    assert.deepEqual(await readdir(folder), []);
    assert.equal((await saved()).length, 0);
  });

  test('can be changed and removed', async () => {
    const first = await uploaded();
    const second = await uploaded(ZIP, 'code.zip');
    const changed = await change(second.id, { title: '  All   the code ' });
    assert.equal(changed.status, 200);
    assert.deepEqual(changed.body.resources, [first, { ...second, title: 'All the code', allowDownload: false }]);

    const removed = await remove(first.id);
    assert.equal(removed.status, 200);
    assert.deepEqual(removed.body.resources.map(({ id }) => id), [second.id]);
    assert.deepEqual(await readdir(folder), [(await saved())[0].file]);
    for (const response of [await remove(first.id), await change(first.id), await download(first.id), await remove('x'), await download('x')]) {
      assert.equal(response.status, 404);
    }
  });

  test('refuse wrong details', async () => {
    const { id } = await uploaded();
    const wrong = {
      title: ['', '  ', 'x'.repeat(101), { $ne: null }],
      section: [undefined, '', UNKNOWN_ID],
      allowDownload: [undefined, 'yes', 1],
    };
    for (const [field, values] of Object.entries(wrong)) {
      for (const value of values) {
        const response = await change(id, { [field]: value });
        assert.equal(response.status, 400);
        assert.deepEqual(Object.keys(response.body.fields), [field]);
      }
    }
    assert.equal((await saved())[0].title, 'notes');
  });

  test('can belong to a section of the same course', async () => {
    const { id } = await uploaded();
    const other = await uploaded(ZIP, 'code.zip');
    await Course.updateOne({ _id: courseId }, { sections: [{ title: 'Start' }, { title: 'More' }] });
    const [first, second] = (await Course.findById(courseId)).sections.map((section) => section.id);
    const changed = await change(id, { section: first });
    assert.deepEqual(changed.body.resources.map(({ section }) => section), [first, null]);
    await change(other.id, { section: second });
    assert.equal((await change(id, { section: null })).body.resources[0].section, null);
    await change(id, { section: first });

    // Without its section, the file belongs to the whole course.
    const removed = await send('delete', `/sections/${first}`);
    assert.equal(removed.body.movedResources, 1);
    const { resources } = (await send('get', '')).body.course;
    assert.deepEqual(resources.map(({ section }) => section), [null, second]);
    assert.deepEqual((await change(id, { section: first })).body.fields, { section: 'This section is not there any more' });
  });

  test('are deleted with the draft', async () => {
    await uploaded();
    await uploaded(ZIP, 'code.zip');
    assert.equal((await readdir(folder)).length, 2);
    assert.equal((await send('delete', '')).status, 200);
    assert.deepEqual(await readdir(folder), []);
  });

  test('cannot change while the course is in review, but can be downloaded', async () => {
    const { id } = await uploaded();
    await Course.updateOne({ _id: courseId }, { status: 'review' });
    for (const response of [await upload(PDF, 'more.pdf'), await change(id), await remove(id)]) {
      assert.equal(response.status, 409);
      assert.match(response.body.message, /in review/);
    }
    assert.equal((await download(id)).status, 200);
    assert.equal((await readdir(folder)).length, 1);
  });

  test('of someone else are not found, and need a login and the role', async () => {
    const { id } = await uploaded();
    const other = await addUser();
    const student = await addUser(['student', 'admin']);
    for (const [cookie, status] of [[other.cookie, 404], [student.cookie, 403], ['', 401]]) {
      for (const response of [
        await upload(PDF, 'more.pdf', { cookie }),
        await change(id, {}, cookie),
        await remove(id, cookie),
        await download(id, cookie),
      ]) {
        assert.equal(response.status, status);
      }
    }
    // A file is not found through another course of the same instructor.
    const second = await addCourse(instructor.user);
    assert.equal((await send('get', `/resources/${id}/file`, instructor.cookie, second)).status, 404);
    assert.equal((await readdir(folder)).length, 1);
  });

  test('have a limit for the count and the total size, also for uploads at the same moment', async () => {
    const fill = (length, size) =>
      Course.updateOne({ _id: courseId }, { resources: Array.from({ length }, () => ({ title: 'a', name: 'a.pdf', file: 'gone.pdf', type: 'pdf', size })) });
    await fill(28, 1);
    const answers = await Promise.all([1, 2, 3, 4].map((n) => upload(PDF, `${n}.pdf`)));
    assert.deepEqual(answers.map(({ status }) => status).sort(), [201, 201, 409, 409]);
    assert.equal((await saved()).length, 30);
    assert.equal((await readdir(folder)).length, 2);

    await fill(10, 50 * MB);
    assert.equal((await upload(PDF, 'more.pdf')).status, 409);
    await fill(10, 50 * MB - PDF.length);
    assert.equal((await upload(PDF, 'more.pdf')).status, 201);
  });

  test('have a limit for uploads in a short time', async () => {
    const client = request(createApp({ resourceLimit: 1 }));
    assert.equal((await upload(PDF, 'a.pdf', { client })).status, 201);
    assert.equal((await upload(PDF, 'b.pdf', { client })).status, 429);
  });

  test('that are missing on the disk are not found', async () => {
    const { id } = await uploaded();
    await rm(path.join(folder, (await saved())[0].file));
    assert.equal((await download(id)).status, 404);
  });
});

describe('large files', () => {
  let server;
  before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
  });
  after(() => server.close());

  // An upload that says its size but does not send everything by itself.
  const start = (size) =>
    http.request({
      port: server.address().port,
      method: 'POST',
      path: `/api/instructor/courses/${courseId}/resources`,
      headers: {
        Cookie: instructor.cookie,
        'Content-Type': 'application/octet-stream',
        'X-File-Name': 'big.pdf',
        ...(size && { 'Content-Length': size }),
      },
    });
  const waitFor = async (check) => {
    for (let i = 0; i < 100; i += 1) {
      if (await check()) return;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    assert.fail('waited too long');
  };

  test('are refused by their size before they are read', async () => {
    for (const [size, status] of [[50 * MB + 1, 413], [0, 411]]) {
      const call = start(size);
      call.on('error', () => {});
      const answer = new Promise((resolve) => call.once('response', resolve));
      call.write('%PDF-');
      assert.equal((await answer).statusCode, status);
      call.destroy();
    }
    assert.deepEqual(await readdir(folder), []);
  });

  test('of exactly 50 MB are saved', async () => {
    const file = Buffer.alloc(50 * MB, 'a');
    file.write('%PDF-1.4\n', 0);
    file.write('%%EOF', file.length - 5);
    assert.equal((await upload(file, 'big.pdf')).status, 201);
    assert.ok((await readFile(path.join(folder, (await saved())[0].file))).equals(file));
  });

  test('leave nothing behind when the upload stops half way', async () => {
    const call = start(10 * MB);
    call.on('error', () => {});
    call.write(Buffer.alloc(MB, '%PDF-'));
    await waitFor(async () => (await readdir(folder)).some((name) => name.endsWith('.part')));
    call.destroy();
    await waitFor(async () => (await readdir(folder)).length === 0);
    assert.equal((await saved()).length, 0);
  });

  test('leave nothing behind when the draft is deleted during the upload', async () => {
    const call = start(PDF.length);
    const answer = new Promise((resolve) => call.once('response', resolve));
    call.write(PDF.subarray(0, 10));
    await waitFor(async () => (await readdir(folder)).length === 1);
    assert.equal((await send('delete', '')).status, 200);
    call.end(PDF.subarray(10));
    assert.equal((await answer).statusCode, 404);
    assert.deepEqual(await readdir(folder), []);
  });
});
