// Express 4 does not catch errors from async functions, so pass them on to the error handler.
export function asyncHandler(handler) {
  return (req, res, next) => handler(req, res, next).catch(next);
}
