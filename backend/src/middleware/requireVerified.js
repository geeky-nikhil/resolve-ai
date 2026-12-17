import { User } from '../models/User.js';
import { HttpError } from './errorHandler.js';

export async function requireVerified(req, res, next) {
  if (!req.auth?.userId) {
    throw new HttpError(401, 'Unauthorized');
  }

  const verified = await User.exists({
    _id: req.auth.userId,
    verifiedAt: { $ne: null }
  });

  if (!verified) {
    throw new HttpError(
      403,
      'Email verification required'
    );
  }

  next();
}
