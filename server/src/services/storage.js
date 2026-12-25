import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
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

// For files that need a check before every download. They have no address: a controller checks
// who is asking and then sends the content.
export const privateStorage = {
  ...filesIn(privateFolder),
  read: (name) => readFile(path.join(privateFolder(), name)),
};
