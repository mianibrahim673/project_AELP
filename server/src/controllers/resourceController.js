import { pipeline } from 'node:stream/promises';
import { RESOURCE_RULES } from '../config/courses.js';
import Course from '../models/Course.js';
import { checkResourceFile } from '../services/resourceFile.js';
import { privateStorage, wasStopped } from '../services/storage.js';
import { HttpError } from '../utils/httpError.js';
import { parseResource } from '../validators/resource.js';
import { readUploadHeaders } from '../validators/upload.js';
import { notDraft, notFound, ownCourse, ownDraft, readId } from './ownCourse.js';

const { maxFiles, maxTotalMegabytes } = RESOURCE_RULES;
const MAX_TOTAL = maxTotalMegabytes * 1024 * 1024;
const fileNotFound = () => new HttpError(404, 'File not found');

export const resourceView = ({ id, title, name, type, size, section, allowDownload }) => ({
  id,
  title,
  name,
  type,
  size,
  section,
  allowDownload,
});

// The name without its ending. The last part of a cut emoji is left out.
const firstTitle = (name, type) =>
  name.slice(0, -type.length - 1).slice(0, 100).replace(/[\uD800-\uDBFF]$/, '').trim();

const sendResources = (res, course) => res.json({ resources: course.resources.map(resourceView) });

// Finds a draft that has room for one more file of this size.
const withRoom = (own, size) => ({
  ...own,
  $expr: {
    $and: [
      { $lt: [{ $size: { $ifNull: ['$resources', []] } }, maxFiles] },
      { $lte: [{ $add: [{ $sum: '$resources.size' }, size] }, MAX_TOTAL] },
    ],
  },
});

const noRoom = async (own) =>
  (await Course.exists(own))
    ? new HttpError(409, `A course can have up to ${maxFiles} files and ${maxTotalMegabytes} MB in total. Remove a file first.`)
    : notDraft(own);

export async function addResource(req, res) {
  const own = ownDraft(req);
  const { name, type, size } = readUploadHeaders(req, RESOURCE_RULES, 'Choose a PDF, DOCX, PPTX or ZIP file');
  // Before the file is read, so a refused file is not saved first.
  if (!(await Course.exists(withRoom(own, size)))) throw await noRoom(own);

  let file;
  try {
    file = await privateStorage.receive(req, type, (path) => checkResourceFile(path, type));
  } catch (error) {
    if (wasStopped(error)) return; // nobody waits for an answer
    throw error;
  }

  let course;
  try {
    // Checks again, because another upload may have finished in the meantime.
    course = await Course.findOneAndUpdate(
      withRoom(own, size),
      { $push: { resources: { title: firstTitle(name, type), name, file, type, size } } },
      { returnDocument: 'after', runValidators: true },
    );
    if (!course) throw await noRoom(own);
  } catch (error) {
    await privateStorage.discard(file);
    throw error;
  }
  res.status(201);
  sendResources(res, course);
}

const resourceId = (req) => readId(req.params.resourceId, fileNotFound());
const noResource = async (own) => ((await Course.exists(own)) ? fileNotFound() : notDraft(own));

export async function changeResource(req, res) {
  const own = ownDraft(req);
  const id = resourceId(req);
  const { title, section, allowDownload } = parseResource(req.body);
  const wanted = { ...own, 'resources._id': id };
  const course = await Course.findOneAndUpdate(
    // The section must be in the same course.
    section ? { ...wanted, 'sections._id': section } : wanted,
    {
      $set: {
        'resources.$[one].title': title,
        'resources.$[one].section': section,
        'resources.$[one].allowDownload': allowDownload,
      },
    },
    { returnDocument: 'after', runValidators: true, arrayFilters: [{ 'one._id': id }] },
  );
  if (!course) {
    if (await Course.exists(wanted)) {
      throw new HttpError(400, 'Please check the form', { section: 'This section is not there any more' });
    }
    throw await noResource(own);
  }
  sendResources(res, course);
}

export async function deleteResource(req, res) {
  const own = ownDraft(req);
  const id = resourceId(req);
  const course = await Course.findOneAndUpdate(
    { ...own, 'resources._id': id },
    { $pull: { resources: { _id: id } } },
    { returnDocument: 'before' },
  );
  if (!course) throw await noResource(own);

  const old = course.resources.id(id);
  await privateStorage.discard(old.file);
  course.resources.pull(old);
  sendResources(res, course);
}

// Only the instructor's own files for now. It works while the course is in review too.
export async function downloadResource(req, res) {
  const own = ownCourse(req);
  const course = await Course.findOne(own);
  if (!course) throw notFound();
  const resource = course.resources.id(req.params.resourceId);
  if (!resource) throw fileNotFound();

  let file;
  try {
    file = await privateStorage.open(resource.file);
  } catch (error) {
    if (error.code === 'ENOENT') throw fileNotFound();
    throw error;
  }

  // It is downloaded and never shown as a page of this site, and no browser or proxy keeps a copy.
  // attachment() also writes names in Urdu and other scripts safely.
  res.attachment(resource.name).set({
    'Content-Length': file.size,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, no-store',
  });
  if (req.method === 'HEAD') {
    // The website only asks whether the file is still there.
    file.stream.destroy();
    res.end();
    return;
  }
  try {
    await pipeline(file.stream, res);
  } catch (error) {
    // The answer has started, so there is nothing more to tell a user who stopped the download.
    if (error.code !== 'ERR_STREAM_PREMATURE_CLOSE') console.error('Download failed:', error.message);
  }
}
