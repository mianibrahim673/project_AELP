import { HttpError } from '../utils/httpError.js';

export function notFound(req, res, next) {
  const error = new Error(`Not found: ${req.method} ${req.path}`);
  error.status = 404;
  next(error);
}

// Express recognises an error handler by its four parameters.
export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const status = error.status || 500;
  if (status >= 500) {
    console.error(error);
  }

  // Details of unexpected errors stay in the server log. HttpError messages are written for users.
  const isSafe = status < 500 || error instanceof HttpError;
  const message = isSafe ? error.message : 'Something went wrong on the server';
  const code = error instanceof HttpError ? error.code : undefined;
  res.status(status).json({ message, fields: error.fields, code });
}
