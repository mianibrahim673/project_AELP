import { open } from 'node:fs/promises';
import { HttpError } from '../utils/httpError.js';
import { readPart } from '../utils/readPart.js';

// An MP4 file is a row of boxes. Each box starts with its length and a name of four letters, and can
// have more boxes inside. Only these starts are read, never the pictures and the sound.

const MAX_BOXES = 20_000;
const MAX_SECONDS = 24 * 60 * 60;

class NotMp4 extends Error {}

// Gives the boxes between two places of the file, one by one. budget: { left } stops a file that is
// made of millions of tiny boxes.
async function* boxesIn(handle, start, end, budget) {
  let at = start;
  while (at + 8 <= end) {
    budget.left -= 1;
    if (budget.left < 0) throw new NotMp4();

    const head = await readPart(handle, at, 8);
    if (!head) throw new NotMp4();
    let length = head.readUInt32BE(0);
    let headLength = 8;
    if (length === 1) {
      // Too long for 4 bytes, so 8 more bytes have the length.
      const long = await readPart(handle, at + 8, 8);
      if (!long) throw new NotMp4();
      length = Number(long.readBigUInt64BE());
      headLength = 16;
    } else if (length === 0) {
      length = end - at; // until the end
    }
    // A box that is longer than the file: the video was cut.
    if (length < headLength || at + length > end) throw new NotMp4();

    yield { name: head.toString('latin1', 4), start: at + headLength, end: at + length };
    at += length;
  }
}

async function findBox(handle, parent, name, budget) {
  if (!parent) return null;
  for await (const box of boxesIn(handle, parent.start, parent.end, budget)) {
    if (box.name === name) return box;
  }
  return null;
}

// In seconds, or null when the file does not say it.
async function readDuration(handle, moov, budget) {
  const box = await findBox(handle, moov, 'mvhd', budget);
  const data = box && box.end - box.start >= 32 ? await readPart(handle, box.start, 32) : null;
  if (!data) return null;

  // Version 1 has longer numbers. The length is in units, and the other number is units per second.
  const isLong = data[0] === 1;
  const perSecond = data.readUInt32BE(isLong ? 20 : 12);
  const units = isLong ? Number(data.readBigUInt64BE(24)) : data.readUInt32BE(16);
  const seconds = units / perSecond;
  return seconds > 0 && seconds <= MAX_SECONDS ? Math.round(seconds) : null;
}

// A file with only sound has the same boxes, but no track of the type "vide".
async function hasPictures(handle, moov, budget) {
  for await (const track of boxesIn(handle, moov.start, moov.end, budget)) {
    if (track.name === 'trak') {
      const media = await findBox(handle, track, 'mdia', budget);
      const type = await findBox(handle, media, 'hdlr', budget);
      const data = type && (await readPart(handle, type.start, 12));
      if (data?.toString('latin1', 8) === 'vide') return true;
    }
  }
  return false;
}

async function readMp4(handle, size) {
  const budget = { left: MAX_BOXES };
  const found = {};
  let first = null;
  for await (const box of boxesIn(handle, 0, size, budget)) {
    first ??= box;
    found[box.name] ??= box;
  }
  if (first?.name !== 'ftyp' || !found.moov || !found.mdat) throw new NotMp4();

  // The brand "qt  " is a MOV file from a camera or a phone. Many browsers cannot play it.
  const brand = await readPart(handle, first.start, 4);
  if (!brand || brand.toString('latin1') === 'qt  ') throw new NotMp4();
  if (!(await hasPictures(handle, found.moov, budget))) throw new NotMp4();
  return readDuration(handle, found.moov, budget);
}

// Checks what a file really is, because its name can be faked. Returns its length in seconds, or
// null when the file does not say it.
export async function checkVideoFile(path) {
  const handle = await open(path);
  try {
    const { size } = await handle.stat();
    return await readMp4(handle, size);
  } catch (error) {
    if (error instanceof NotMp4) {
      throw new HttpError(400, 'This is not a working MP4 video. Please choose another one.');
    }
    throw error;
  } finally {
    await handle.close();
  }
}
