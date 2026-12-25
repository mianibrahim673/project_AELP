import { open } from 'node:fs/promises';
import { HttpError } from '../utils/httpError.js';

// Checks what a file really is, because its name can be faked. Only small parts of the file are
// read. DOCX and PPTX are ZIP files with fixed names inside. Nothing is ever unpacked, so a small
// ZIP that unpacks to a huge file does no harm here.

const CONTENTS = 0x02014b50; // starts each line in the list of contents of a ZIP
const LOCAL = 0x04034b50; // starts each file inside a ZIP
const END = 0x06054b50; // starts the end of a ZIP
const END_LENGTH = 22;
const MAX_COMMENT = 0xffff;
const MAX_LIST = 4 * 1024 * 1024;

// These names must be in the ZIP.
const NEEDED = {
  docx: ['[Content_Types].xml', 'word/document.xml'],
  pptx: ['[Content_Types].xml', 'ppt/presentation.xml'],
  zip: [],
};

// Reads a part of the file, or returns null when the file does not have all of it.
async function readPart(handle, start, length) {
  if (start < 0) return null;
  const { buffer, bytesRead } = await handle.read(Buffer.alloc(length), 0, length, start);
  return bytesRead === length ? buffer : null;
}

async function isPdf(handle, size) {
  const start = await readPart(handle, 0, 5);
  const end = await readPart(handle, Math.max(0, size - 1024), Math.min(size, 1024));
  return start?.toString('latin1') === '%PDF-' && end.includes('%%EOF');
}

// The end of a ZIP says where its list of contents is. A comment may come after it.
async function findList(handle, size) {
  const length = Math.min(size, END_LENGTH + MAX_COMMENT);
  const tail = await readPart(handle, size - length, length);
  for (let at = length - END_LENGTH; at >= 0; at -= 1) {
    if (tail.readUInt32LE(at) === END && at + END_LENGTH + tail.readUInt16LE(at + 20) === length) {
      const list = {
        count: tail.readUInt16LE(at + 10),
        length: tail.readUInt32LE(at + 12),
        start: tail.readUInt32LE(at + 16),
      };
      // The numbers come from the file, so they are checked before they are used.
      const fits = list.start + list.length <= size - length + at;
      return list.count > 0 && list.length <= MAX_LIST && fits ? list : null;
    }
  }
  return null;
}

// Returns a Map of the names in a ZIP and where each file starts, or null when it is not a ZIP.
async function readNames(handle, size) {
  const list = await findList(handle, size);
  const buffer = list && (await readPart(handle, list.start, list.length));
  if (!buffer) return null;

  const names = new Map();
  let at = 0;
  for (let i = 0; i < list.count; i += 1) {
    if (at + 46 > buffer.length || buffer.readUInt32LE(at) !== CONTENTS) return null;
    const nameEnd = at + 46 + buffer.readUInt16LE(at + 28);
    const next = nameEnd + buffer.readUInt16LE(at + 30) + buffer.readUInt16LE(at + 32);
    if (next > buffer.length) return null;
    names.set(buffer.toString('utf8', at + 46, nameEnd), buffer.readUInt32LE(at + 42));
    at = next;
  }
  return names;
}

async function isZip(handle, size, needed) {
  const names = await readNames(handle, size);
  if (!names || needed.some((name) => !names.has(name))) return false;

  // The list must point to real files, at least for the names that matter.
  for (const name of needed.length > 0 ? needed : [names.keys().next().value]) {
    const start = await readPart(handle, names.get(name), 4);
    if (start?.readUInt32LE(0) !== LOCAL) return false;
  }
  return true;
}

// path: the saved file. type: what its name says.
export async function checkResourceFile(path, type) {
  const handle = await open(path);
  try {
    const { size } = await handle.stat();
    const fine = type === 'pdf' ? await isPdf(handle, size) : await isZip(handle, size, NEEDED[type]);
    if (!fine) throw new HttpError(400, `This is not a working ${type.toUpperCase()} file. Please choose another one.`);
  } finally {
    await handle.close();
  }
}
