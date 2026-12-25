import express from 'express';
import { HttpError } from '../utils/httpError.js';

const read = express.raw({ type: ['image/jpeg', 'image/png'], limit: '2mb' });

// Puts the sent file in req.body. It stops reading at 2 MB, so a huge file cannot fill the memory.
export function readPhoto(req, res, next) {
  read(req, res, (error) => {
    next(error?.type === 'entity.too.large' ? new HttpError(413, 'Choose a photo up to 2 MB') : error);
  });
}
