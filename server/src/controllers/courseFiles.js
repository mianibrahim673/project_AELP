import { pipeline } from 'node:stream/promises';
import { privateStorage } from '../services/storage.js';
import { HttpError } from '../utils/httpError.js';

// Sends the private videos and files of a course. These functions do not ask who the user is: the
// caller finds the course first, and only when this user may open it.

export const lessonNotFound = () => new HttpError(404, 'Lesson not found');
export const fileNotFound = () => new HttpError(404, 'File not found');

export const sendVideo = (res, course, lessonId) =>
  sendVideoFile(res, course.lessons.id(lessonId)?.file, lessonNotFound);

// file: the name in the private folder, or nothing. notFound: makes the error for a missing video.
export async function sendVideoFile(res, file, notFound) {
  if (!file) throw notFound();

  try {
    await privateStorage.send(res, file, {
      'Content-Type': 'video/mp4',
      'Content-Disposition': 'inline',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    });
  } catch (error) {
    if (error.code === 'ENOENT') throw notFound();
    throw error;
  }
}

// inline: shows the file in the browser. Only for a PDF, which cannot run scripts on this site.
export async function sendResource(req, res, course, resourceId, { inline = false } = {}) {
  const resource = course.resources.id(resourceId);
  if (!resource) throw fileNotFound();

  let file;
  try {
    file = await privateStorage.open(resource.file);
  } catch (error) {
    if (error.code === 'ENOENT') throw fileNotFound();
    throw error;
  }

  // Without inline it is downloaded and never shown as a page of this site, and no browser or proxy keeps a copy.
  // attachment() also writes names in Urdu and other scripts safely.
  res.attachment(resource.name).set({
    'Content-Length': file.size,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, no-store',
  });
  if (inline) {
    res.set({
      'Content-Disposition': res.get('Content-Disposition').replace(/^attachment/, 'inline'),
      // The rules for the pages of the website would stop the PDF viewer of some browsers.
      'Content-Security-Policy': "frame-ancestors 'none'",
    });
  }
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
