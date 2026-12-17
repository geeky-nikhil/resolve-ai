import mongoose from 'mongoose';

const invitationSchema = new mongoose.Schema({
  orgId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  invitedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  role: {
    type: String,
    enum: ['AGENT', 'CUSTOMER'],
    required: true
  },

  expiresAt: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

invitationSchema.index(
  { orgId: 1, userId: 1 },
  { unique: true }
);

invitationSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

export const Invitation = mongoose.model(
  'Invitation',
  invitationSchema
);
