import {
  randomInt,
  randomUUID,
  createHmac
} from 'node:crypto';

import { User } from '../models/User.js';
import { mail } from './mail.js';
import { HttpError } from '../middleware/errorHandler.js';

import {
  verificationPolicy as policy,
  validateVerificationConfig
} from '../config/verification.js';

export function makeCode() {
  return String(
    randomInt(0, 10 ** policy.codeLength)
  ).padStart(policy.codeLength, '0');
}

export function codeDigest(userId, challengeId, code) {
  validateVerificationConfig();

  return createHmac(
    'sha256',
    Buffer.from(process.env.OTP_SECRET, 'hex')
  )
    .update(`verify-email:${userId}:${challengeId}:${code}`)
    .digest('hex');
}

export async function requestVerification(userId) {
  const now = Date.now();
  const code = makeCode();
  const challengeId = randomUUID();

  const challenge = {
    id: challengeId,
    digest: codeDigest(userId, challengeId, code),
    expiresAt: new Date(now + policy.expiryMs),
    sentAt: new Date(now),
    attempts: 0
  };

  const user = await User.findOneAndUpdate(
    {
      _id: userId,
      verifiedAt: null,
      $or: [
        { 'challenge.sentAt': { $exists: false } },
        {
          'challenge.sentAt': {
            $lte: new Date(now - policy.resendCooldownMs)
          }
        }
      ]
    },
    {
      $set: { challenge }
    },
    {
      returnDocument: 'after'
    }
  ).select('email');

  if (!user) {
    throw new HttpError(
      429,
      'Verification unavailable or requested too recently'
    );
  }

  try {
    await mail.send(user.email, code);
  } catch {
    await User.updateOne(
      {
        _id: userId,
        'challenge.id': challengeId
      },
      {
        $unset: { challenge: 1 }
      }
    );

    throw new HttpError(
      503,
      'Email delivery unavailable'
    );
  }

  return {
    challengeId,
    expiresIn: policy.expiryMs / 1000
  };
}

export async function confirmVerification(
  userId,
  challengeId,
  code
) {
  const digest = codeDigest(userId, challengeId, code);

  const eligible = () => ({
    _id: userId,
    verifiedAt: null,
    'challenge.id': challengeId,
    'challenge.expiresAt': { $gt: new Date() },
    'challenge.attempts': { $lt: policy.maxAttempts }
  });

  const result = await User.updateOne(
    {
      ...eligible(),
      'challenge.digest': digest
    },
    {
      $set: { verifiedAt: new Date() },
      $unset: { challenge: 1 }
    }
  );

  if (result.modifiedCount === 1) {
    return;
  }

  await User.updateOne(
    {
      ...eligible(),
      'challenge.digest': { $ne: digest }
    },
    {
      $inc: { 'challenge.attempts': 1 }
    }
  );

  throw new HttpError(
    400,
    'Invalid or expired verification code'
  );
}
