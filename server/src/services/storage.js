import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

// The only file that knows where uploads are kept. To move them to Amazon S3, change only this file.
const DEFAULT_FOLDER = fileURLToPath(new URL('../../uploads', import.meta.url));
const folder = () => process.env.UPLOADS_DIR || DEFAULT_FOLDER;

export const storage = {
  // Returns the new file name. It is random, so nobody can guess or overwrite another file.
  async save(buffer, extension) {
    const name = `${randomUUID()}.${extension}`;
    await mkdir(folder(), { recursive: true });
    await writeFile(path.join(folder(), name), buffer);
    return name;
  },

  async remove(name) {
    await rm(path.join(folder(), name), { force: true });
  },

  // The website puts its API address in front of a value that starts with "/".
  url: (name) => (name ? `/files/${name}` : null),

  // Serves the saved files. A name never gets new content, so browsers may keep the file.
  router: () =>
    express.static(folder(), {
      index: false,
      redirect: false,
      immutable: true,
      maxAge: '30d',
      setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
    }),
};
