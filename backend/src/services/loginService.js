import { randomBytes } from 'node:crypto';
import { User } from '../models/User.js';
import { Membership } from '../models/Membership.js';
import { Session } from '../models/Session.js';
import {
  hashPassword,
  verifyPassword
} from '../utils/password.js';
import { signAccess } from './accessToken.js';
import { HttpError } from '../middleware/errorHandler.js';
import { SESSION_LIFETIME_MS } from '../config/cookies.js';
import {
  generateRefreshSecret,
  digestRefreshSecret
} from './refresh.js';

const dummyHash = hashPassword(
  randomBytes(32).toString('hex')
);

export async function loginUser({
  email,
  password,
  orgId
}) {
  const user = await User.findOne({ email })
    .select('+passwordHash');

  const validPassword = await verifyPassword(
    user?.passwordHash ?? await dummyHash,
    password
  );

  if (!user || !validPassword) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const membership = await Membership.findOne({
    userId: user._id,
    orgId
  });

  if (!membership) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const refreshSecret = generateRefreshSecret();

  const session = new Session({
    userId: user._id,
    orgId: membership.orgId,
    currentHash: digestRefreshSecret(refreshSecret),
    expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS)
  });

  const accessToken = signAccess({
    userId: user._id,
    sessionId: session._id,
    orgId: membership.orgId
  });

  await session.save();

  return {
    refreshCookie: `${session._id}.${refreshSecret}`,
    sessionExpiresAt: session.expiresAt,
    accessToken,
    expiresIn: 600,
    user: {
      id: user._id,
      email: user.email
    },
    organization: {
      id: membership.orgId
    }
  };
}
