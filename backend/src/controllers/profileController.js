import { HttpError } from '../middleware/errorHandler.js';

export function getProfile(req, res) {
  if (!req.auth) {
    throw new HttpError(401, 'Unauthorized');
  }

  res.set('Cache-Control', 'no-store');

  res.status(200).json({
    userId: req.auth.userId,
    orgId: req.auth.orgId,
    role: req.auth.role
  });
}
