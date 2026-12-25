import express from 'express';
import { HttpError } from '../utils/httpError.js';

// Puts the sent file in req.body. It stops reading at the limit, so a huge file cannot fill the
// memory. types: the content types to read. Any other request gets no file in req.body.
export function readUpload({ types, megabytes }) {
  const read = express.raw({ type: types, limit: megabytes * 1024 * 1024 });

  return (req, res, next) => {
    read(req, res, (error) => {
      const tooLarge = error?.type === 'entity.too.large';
      next(tooLarge ? new HttpError(413, `Choose a file up to ${megabytes} MB`) : error);
    });
  };
}
