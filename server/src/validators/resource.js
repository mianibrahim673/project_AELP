import { RESOURCE_RULES } from '../config/courses.js';
import { HttpError } from '../utils/httpError.js';
import { text } from '../utils/text.js';
import { lengthProblem, refuseProblems } from './fields.js';

const { types, maxMegabytes } = RESOURCE_RULES;
const MAX_NAME = 120;

// Not allowed in file names, or invisible signs that can make "exe.pdf" look like something else.
const UNSAFE = /[\p{Cc}\p{Bidi_Control}<>:"/\\|?*]/gu;

// The website sends the name with encodeURIComponent, because a header cannot carry Urdu letters.
function decodeName(value = '') {
  try {
    return decodeURIComponent(value).normalize('NFC');
  } catch {
    return '';
  }
}

// Reads what an upload says about itself, before any of the file is read.
export function readUploadHeaders(req) {
  if (!req.is('application/octet-stream')) throw new HttpError(415, 'Send the file as application/octet-stream');

  // Node never reads more than this number, so it is safe as the limit.
  const size = Number(req.get('Content-Length'));
  if (!Number.isInteger(size)) throw new HttpError(411, 'The size of the file is missing');
  if (size === 0) throw new HttpError(400, 'This file is empty');
  if (size > maxMegabytes * 1024 * 1024) throw new HttpError(413, `Choose a file up to ${maxMegabytes} MB`);

  const clean = decodeName(req.get('X-File-Name')).replace(UNSAFE, '').replace(/\s+/g, ' ').trim();
  const dot = clean.lastIndexOf('.');
  const type = clean.slice(dot + 1).toLowerCase();
  if (dot < 0 || !types.includes(type)) throw new HttpError(400, 'Choose a PDF, DOCX, PPTX or ZIP file');

  // Split into whole letters, so a long name is never cut inside one.
  const base = [...clean.slice(0, dot)].slice(0, MAX_NAME).join('').trim() || 'file';
  return { name: `${base}.${type}`, type, size };
}

export function parseResource(body) {
  const title = text(body?.title).replace(/\s+/g, ' ');
  refuseProblems({
    title: lengthProblem(title, 1, 100),
    // There are no sections before AELP-57. It checks here that the section is in this course.
    section: body?.section === null ? null : 'Choose where the file belongs',
    allowDownload: typeof body?.allowDownload === 'boolean' ? null : 'Choose yes or no',
  });
  return { title, section: null, allowDownload: body.allowDownload };
}
