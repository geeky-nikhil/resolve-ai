import { Session } from '../models/Session.js';
import { Membership } from '../models/Membership.js';

import {
  generateRefreshSecret,
  digestRefreshSecret
} from './refresh.js';

import { signAccess } from './accessToken.js';
import { HttpError } from '../middleware/errorHandler.js';

function unauthorized() {
  throw new HttpError(401, 'Unauthorized');
}

export async function rotateRefresh(cookie) {
  const parts = /^([a-f0-9]{24})\.([A-Za-z0-9_-]{43})$/
    .exec(cookie || '');

  if (!parts) unauthorized();

  const [, sessionId, secret] = parts;

  const oldHash = digestRefreshSecret(secret);
  const newSecret = generateRefreshSecret();

  const session = await Session.findOneAndUpdate(
    {
      _id: sessionId,
      currentHash: oldHash,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
      version: { $lt: 2048 }
    },
    {
      $set: {
        currentHash: digestRefreshSecret(newSecret)
      },
      $push: {
        usedHashes: oldHash
      },
      $inc: {
        version: 1
      }
    },
    {
      returnDocument: 'after'
    }
  );

  if (!session) {
    await Session.updateOne(
      {
        _id: sessionId,
        usedHashes: oldHash,
        revokedAt: null,
        expiresAt: { $gt: new Date() }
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

    unauthorized();
  }

  const membership = await Membership.exists({
    userId: session.userId,
    orgId: session.orgId
  });

  if (!membership) {
    await Session.updateOne(
      { _id: session._id },
      {
        $set: {
          revokedAt: new Date(),
          currentHash: null
        }
      }
    );

    unauthorized();
  }

  const accessToken = signAccess({
    userId: session.userId,
    sessionId: session._id,
    orgId: session.orgId
  });

  return {
    accessToken,
    refreshCookie: `${session._id}.${newSecret}`,
    expiresAt: session.expiresAt
  };
}
