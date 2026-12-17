import { User } from '../models/User.js';
import { Membership } from '../models/Membership.js';
import { Invitation } from '../models/Invitation.js';
import { HttpError } from '../middleware/errorHandler.js';

export async function inviteMember(auth, email, role) {
  if (auth.role !== 'ADMIN') {
    throw new HttpError(403, 'Forbidden');
  }

  const user = await User.findOne({ email, verifiedAt: { $ne: null } }).select('_id');

  if (!user) {
    throw new HttpError(404, 'Account not found');
  }

  const existing = await Membership.exists({
    userId: user._id,
    orgId: auth.orgId
  });

  if (existing) {
    throw new HttpError(409, 'Already a member');
  }

  const invite = await Invitation.findOneAndUpdate(
    {
      orgId: auth.orgId,
      userId: user._id
    },
    {
      $set: {
        invitedBy: auth.userId,
        role,
        expiresAt: new Date(Date.now() + 86400000)
      }
    },
    {
      upsert: true,
      returnDocument: 'after',
      runValidators: true
    }
  );

  return {
    id: invite._id,
    role: invite.role,
    expiresAt: invite.expiresAt
  };
}

export async function acceptInvitation(auth, invitationId) {
  const invitation = await Invitation.findOneAndDelete({
    _id: invitationId,
    userId: auth.userId,
    expiresAt: { $gt: new Date() }
  });

  if (!invitation) {
    throw new HttpError(404, 'Invitation unavailable');
  }

  try {
    const membership = await Membership.create({
      orgId: invitation.orgId,
      userId: auth.userId,
      role: invitation.role
    });

    return {
      orgId: membership.orgId,
      role: membership.role
    };
  } catch (error) {
    if (error.code === 11000) {
      throw new HttpError(409, 'Already a member');
    }

    throw error;
  }
}

export async function changeRole(auth, userId, role) {
  if (auth.role !== 'ADMIN') {
    throw new HttpError(403, 'Forbidden');
  }

  const membership = await Membership.findOneAndUpdate(
    {
      orgId: auth.orgId,
      userId,
      role: { $in: ['AGENT', 'CUSTOMER'] }
    },
    {
      $set: { role }
    },
    {
      returnDocument: 'after',
      runValidators: true
    }
  );

  if (!membership) {
    throw new HttpError(404, 'Member unavailable');
  }

  return {
    userId: membership.userId,
    role: membership.role
  };
}
