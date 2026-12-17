import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  text: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },

  sentAt: {
    type: Date,
    default: Date.now
  }
});

const ticketSchema = new mongoose.Schema({
  orgId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },

  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },

  status: {
    type: String,
    enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED'],
    default: 'OPEN'
  },

  priority: {
    type: String,
    enum: ['LOW', 'NORMAL', 'HIGH'],
    default: 'NORMAL'
  },

  messages: {
    type: [messageSchema],
    default: []
  }
}, {
  timestamps: true
});

ticketSchema.index({ orgId: 1, createdAt: -1 });

ticketSchema.index({
  orgId: 1,
  createdBy: 1,
  createdAt: -1
});

export const Ticket = mongoose.model('Ticket', ticketSchema);
