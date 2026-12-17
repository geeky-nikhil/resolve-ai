import { verifyAccess } from '../services/accessToken.js';
import { Session } from '../models/Session.js';
import { Membership } from '../models/Membership.js';
import { HttpError } from './errorHandler.js';

export async function requireAuth(req, res, next) {
  const header = req.get('Authorization') || '';
  const match = /^Bearer (\S+)$/i.exec(header);

  if (!match) {
    throw new HttpError(401, 'Unauthorized');
  }

  let claims;

  try {
    claims = verifyAccess(match[1]);
  } catch {
    throw new HttpError(401, 'Unauthorized');
  }

  const session = await Session.findOne({
    _id: claims.sid,
    userId: claims.sub,
    orgId: claims.org,
    revokedAt: null,
    expiresAt: { $gt: new Date() }
  }).lean();

  if (!session) {
    throw new HttpError(401, 'Unauthorized');
  }

  const membership = await Membership.findOne({
    userId: claims.sub,
    orgId: claims.org
  }).lean();

  if (!membership) {
    throw new HttpError(401, 'Unauthorized');
  }

  req.auth = {
    userId: claims.sub,
    orgId: claims.org,
    sessionId: claims.sid,
    role: membership.role
  };

  next();
}
