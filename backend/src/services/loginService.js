import { randomBytes } from 'node:crypto';
import { User } from '../models/User.js';
import { Membership } from '../models/Membership.js';
import { Session } from '../models/Session.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signAccess } from './accessToken.js';
import { HttpError } from '../middleware/errorHandler.js';

const dummyHash = hashPassword(
  randomBytes(32).toString('hex')
);

export async function loginUser({ email, password, orgId }) {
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

  const session = new Session({
    userId: user._id,
    orgId: membership.orgId,
    expiresAt: new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    )
  });

  const accessToken = signAccess({
    userId: user._id,
    sessionId: session._id,
    orgId: membership.orgId
  });

  await session.save();

  return {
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
