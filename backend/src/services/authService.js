import { User } from '../models/User.js';
import { Organization } from '../models/Organization.js';
import { Membership } from '../models/Membership.js';
import { hashPassword } from '../utils/password.js';
import { HttpError } from '../middleware/errorHandler.js';

export async function registerUser({ email, password, orgName }) {
  const normalizedEmail = email.trim().toLowerCase();

  await Promise.all([
    User.init(),
    Organization.init(),
    Membership.init()
  ]);

  const existingUser = await User.exists({
    email: normalizedEmail
  });

  if (existingUser) {
    throw new HttpError(409, 'Email already registered');
  }

  const passwordHash = await hashPassword(password);

  let user;
  let organization;

  try {
    user = await User.create({
      email: normalizedEmail,
      passwordHash
    });

    organization = await Organization.create({
      name: orgName
    });

    const membership = await Membership.create({
      userId: user._id,
      orgId: organization._id,
      role: 'ADMIN'
    });

    return {
      user: {
        id: user._id,
        email: user.email,
        verifiedAt: user.verifiedAt
      },
      organization: {
        id: organization._id,
        name: organization.name
      },
      role: membership.role
    };
  } catch (error) {
    // Compensating cleanup until transactions are implemented.
    if (user && organization) {
      await Membership.deleteOne({
        userId: user._id,
        orgId: organization._id
      });
    }

    if (organization) {
      await Organization.deleteOne({
        _id: organization._id
      });
    }

    if (user) {
      await User.deleteOne({ _id: user._id });
    }

    if (error.code === 11000 && error.keyPattern?.email) {
      throw new HttpError(409, 'Email already registered');
    }

    throw error;
  }
}
