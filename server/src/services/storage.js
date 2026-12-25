import { randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { finished, pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import express from 'express';

// The only file that knows where uploads are kept. To move them to Amazon S3, change only this file.
const DEFAULT_FOLDER = fileURLToPath(new URL('../../uploads', import.meta.url));
const publicFolder = () => process.env.UPLOADS_DIR || DEFAULT_FOLDER;
// Beside the public folder and not inside it, so the public address can never reach it.
const privateFolder = () => `${publicFolder()}-private`;

const filesIn = (folder) => {
  const remove = (name) => rm(path.join(folder(), name), { force: true });

  return {
    // Returns the new file name. It is random, so nobody can guess or overwrite another file.
    async save(buffer, extension) {
      const name = `${randomUUID()}.${extension}`;
      await mkdir(folder(), { recursive: true });
      await writeFile(path.join(folder(), name), buffer);
      return name;
    },

    // For a file that the database no longer names. The user's request has worked already, so a
    // file that cannot be deleted is only worth a note in the log.
    discard: (name) => remove(name).catch((error) => console.error('File not deleted:', error.message)),
  };
};

// For files that anyone with the address may see, such as profile photos.
export const storage = {
  ...filesIn(publicFolder),

  // The website puts its API address in front of a value that starts with "/".
  url: (name) => (name ? `/files/${name}` : null),

  // Serves the saved files. A name never gets new content, so browsers may keep the file.
  router: () =>
    express.static(publicFolder(), {
      index: false,
      redirect: false,
      immutable: true,
      maxAge: '30d',
      setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
    }),
};

// Whether an upload ended because the user closed the page or stopped it.
export const wasStopped = (error) => ['ERR_STREAM_PREMATURE_CLOSE', 'ECONNRESET'].includes(error.code);

// For files that need a check before every download. They have no address: a controller checks
// who is asking and then sends the content.
export const privateStorage = {
  ...filesIn(privateFolder),
  read: (name) => readFile(path.join(privateFolder(), name)),

  // For large files: writes them to the disk piece by piece, so they never fill the memory.
  // check(path) looks at the saved file and throws when it is refused. Returns the new file name.
  // Until then the file ends in ".part", and it is deleted when anything goes wrong.
  async receive(stream, extension, check) {
    const name = `${randomUUID()}.${extension}`;
    const target = path.join(privateFolder(), name);
    const part = `${target}.part`;
    await mkdir(privateFolder(), { recursive: true });

    const output = createWriteStream(part, { flags: 'wx' });
    try {
      await pipeline(stream, output);
      await check(part);
      await rename(part, target);
      return name;
    } catch (error) {
      // Windows cannot always delete a file that is still open.
      if (!output.closed) await finished(output).catch(() => {});
      await this.discard(`${name}.part`);
      throw error;
    }
  },

  // Returns { size, stream } for sending a file piece by piece.
  async open(name) {
    const handle = await open(path.join(privateFolder(), name));
    const { size } = await handle.stat();
    return { size, stream: handle.createReadStream() };
  },

  // Answers a request with a file. The browser may ask for one part of it, so a user can jump to any
  // place in a video. headers: only set when the file is really sent.
  send: (res, name, headers) =>
    new Promise((resolve, reject) => {
      res.sendFile(name, { root: path.resolve(privateFolder()), headers, cacheControl: false }, (error) =>
        // After the answer has started, an error only means that the user stopped it.
        !error || res.headersSent ? resolve() : reject(error),
      );
    }),
};
