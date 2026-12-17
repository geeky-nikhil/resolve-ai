import mongoose from 'mongoose';

const membershipSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  orgId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },

  role: {
    type: String,
    enum: ['ADMIN', 'AGENT', 'CUSTOMER'],
    required: true
  }
}, {
  timestamps: true
});

membershipSchema.index(
  { orgId: 1, userId: 1 },
  { unique: true }
);

export const Membership = mongoose.model(
  'Membership',
  membershipSchema
);
