import { HttpError } from '../utils/httpError.js';
import { isJpg, redrawPicture } from './photo.js';

const MAX_SIDE = 3000;

// A PDF starts with %PDF- and has %%EOF near its end. A cut or renamed file fails this check.
const isPdf = (buffer) =>
  buffer.subarray(0, 5).toString('latin1') === '%PDF-' &&
  buffer.subarray(-1024).toString('latin1').includes('%%EOF');

// Checks a certificate and returns { file, type }, where type is pdf or jpg.
export async function prepareProof(buffer) {
  if (Buffer.isBuffer(buffer)) {
    if (isPdf(buffer)) return { file: buffer, type: 'pdf' };
    if (isJpg(buffer)) {
      // Large enough to stay readable, and never made bigger than it was.
      const size = { width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true };
      return { file: await redrawPicture(buffer, size), type: 'jpg' };
    }
  }
  throw new HttpError(400, 'Choose a PDF or JPG file');
}
