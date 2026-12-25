import sharp from 'sharp';
import { HttpError } from '../utils/httpError.js';

const SIZE = 512;
const MAX_PIXELS = 50_000_000;

// The first bytes of a file show its real type. The file name and content type can be faked.
const JPG_START = Buffer.from([0xff, 0xd8, 0xff]);
const PNG_START = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const startsWith = (buffer, start) => buffer.subarray(0, start.length).equals(start);

// Returns a new square JPG. Drawing it again proves that it is a real picture, and removes
// anything hidden in the file, such as the place where a phone took the photo.
export async function preparePhoto(buffer) {
  const refused = new HttpError(400, 'Choose a JPG or PNG photo');
  if (!Buffer.isBuffer(buffer)) throw refused;
  if (!startsWith(buffer, JPG_START) && !startsWith(buffer, PNG_START)) throw refused;

  try {
    return await sharp(buffer, { limitInputPixels: MAX_PIXELS, failOn: 'error' })
      .rotate() // phones store the direction separately
      .resize(SIZE, SIZE, { fit: 'cover' })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch {
    throw new HttpError(400, 'This photo could not be read. Please choose another one.');
  }
}
