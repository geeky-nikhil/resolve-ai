import mongoose from 'mongoose';

const challengeSchema = new mongoose.Schema({
  id: String,
  digest: String,
  expiresAt: Date,
  sentAt: Date,
  attempts: {
    type: Number,
    default: 0
  }
}, {
  _id: false
});

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  passwordHash: {
    type: String,
    required: true,
    select: false
  },

  verifiedAt: {
    type: Date,
    default: null
  },

  challenge: {
    type: challengeSchema,
    select: false,
    default: undefined
  }
}, {
  timestamps: true
});

export const User = mongoose.model('User', userSchema);
