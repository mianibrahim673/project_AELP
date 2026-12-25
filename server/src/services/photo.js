import sharp from 'sharp';
import { HttpError } from '../utils/httpError.js';

const MAX_PIXELS = 50_000_000;

// The first bytes of a file show its real type. The file name and content type can be faked.
const JPG_START = Buffer.from([0xff, 0xd8, 0xff]);
const PNG_START = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const startsWith = (buffer, start) => buffer.subarray(0, start.length).equals(start);

export const isJpg = (buffer) => startsWith(buffer, JPG_START);
const isPng = (buffer) => startsWith(buffer, PNG_START);

// Returns a new JPG. Drawing it again proves that it is a real picture, and removes anything
// hidden in the file, such as the place where a phone took the photo.
// resize: the options of sharp's resize.
export async function redrawPicture(buffer, resize) {
  try {
    return await sharp(buffer, { limitInputPixels: MAX_PIXELS, failOn: 'error' })
      .rotate() // phones store the direction separately
      .resize(resize)
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch {
    throw new HttpError(400, 'This picture could not be read. Please choose another one.');
  }
}

async function prepare(buffer, width, height) {
  if (!Buffer.isBuffer(buffer) || !(isJpg(buffer) || isPng(buffer))) {
    throw new HttpError(400, 'Choose a JPG or PNG photo');
  }
  return redrawPicture(buffer, { width, height, fit: 'cover' });
}

// A small square JPG for a profile.
export const preparePhoto = (buffer) => prepare(buffer, 512, 512);

// A wide JPG for the cover of a project.
export const prepareCover = (buffer) => prepare(buffer, 960, 540);

// The same shape, but larger, for the cover of a course.
export const prepareCourseCover = (buffer) => prepare(buffer, 1280, 720);
