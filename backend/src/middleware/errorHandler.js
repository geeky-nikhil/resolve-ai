export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Malformed JSON'
    });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Payload too large'
    });
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: err.message
    });
  }

  if (err.name === 'ValidationError' ||
      err.name === 'CastError') {
    return res.status(400).json({
      error: 'Validation failed'
    });
  }

  console.error('Internal error:', err.name);

  return res.status(500).json({
    error: 'Internal server error'
  });
}
