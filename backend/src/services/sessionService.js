import { Session } from '../models/Session.js';

export function findActiveSession({
  sessionId,
  userId,
  orgId
}) {
  return Session.findOne({
    _id: sessionId,
    userId,
    orgId,
    revokedAt: null,
    expiresAt: { $gt: new Date() }
  }).lean();
}

export async function revokeSession({
  sessionId,
  userId,
  orgId
}) {
  return Session.updateOne(
    {
      _id: sessionId,
      userId,
      orgId,
      revokedAt: null
    },
    {
      $set: {
        revokedAt: new Date(),
        currentHash: null
      },
      $inc: {
        version: 1
      }
    }
  );
}
