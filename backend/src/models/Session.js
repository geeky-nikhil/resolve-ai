import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  orgId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },

  expiresAt: {
    type: Date,
    required: true
  },

  revokedAt: {
    type: Date,
    default: null
  },

  currentHash: {
    type: String,
    default: null,
    select: false
  },

  usedHashes: {
    type: [String],
    default: [],
    select: false
  },

  version: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true
});

sessionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

export const Session = mongoose.model(
  'Session',
  sessionSchema
);

