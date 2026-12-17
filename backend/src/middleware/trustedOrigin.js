import { HttpError } from './errorHandler.js';

export function requireTrustedOrigin(req, res, next) {
  const trustedOrigin = process.env.APP_ORIGIN;
  const origin = req.get('Origin');

  if (!trustedOrigin) {
    throw new HttpError(500, 'Origin configuration missing');
  }

  if (!origin || origin !== trustedOrigin) {
    throw new HttpError(403, 'Origin not allowed');
  }

  next();
}
