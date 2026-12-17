import { Router } from 'express';
import mongoose from 'mongoose';
import { Ticket } from '../models/Ticket.js';

export const tickets = Router();

// Validate MongoDB ObjectId
tickets.param('id', (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({
      error: 'Invalid ticket ID'
    });
  }

  next();
});

// GET all tickets with optional filtering
tickets.get('/', async (req, res) => {
  const { status } = req.query;
  const filter = {};

  if (status !== undefined) {
    if (!['OPEN', 'IN_PROGRESS', 'RESOLVED'].includes(status)) {
      return res.status(400).json({
        error: 'Invalid status'
      });
    }

    filter.status = status;
  }

  const records = await Ticket.find(filter)
    .sort({ createdAt: -1 });

  res.json(records);
});

// GET ticket by ID
tickets.get('/:id', async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);

  if (!ticket) {
    return res.status(404).json({
      error: 'Ticket not found'
    });
  }

  res.json(ticket);
});

// POST create ticket
tickets.post('/', async (req, res) => {
  const { title, description } = req.body ?? {};

  if (
    typeof title !== 'string' ||
    !title.trim() ||
    title.trim().length > 120 ||
    typeof description !== 'string' ||
    !description.trim() ||
    description.length > 2000
  ) {
    return res.status(400).json({
      error: 'Invalid ticket'
    });
  }

  const ticket = await Ticket.create({
    title: title.trim(),
    description: description.trim()
  });

  res.status(201).json(ticket);
});

// PATCH ticket
tickets.patch('/:id', async (req, res) => {
  const updates = req.body ?? {};
  const allowedFields = ['title', 'description', 'priority'];
  const fields = Object.keys(updates);

  if (
    fields.length === 0 ||
    fields.some(field => !allowedFields.includes(field))
  ) {
    return res.status(400).json({
      error: 'Invalid update fields'
    });
  }

  if (
    'title' in updates &&
    (
      typeof updates.title !== 'string' ||
      !updates.title.trim() ||
      updates.title.trim().length > 120
    )
  ) {
    return res.status(400).json({
      error: 'Invalid title'
    });
  }

  if (
    'description' in updates &&
    (
      typeof updates.description !== 'string' ||
      !updates.description.trim() ||
      updates.description.length > 2000
    )
  ) {
    return res.status(400).json({
      error: 'Invalid description'
    });
  }

  if (
    'priority' in updates &&
    !['LOW', 'NORMAL', 'HIGH'].includes(updates.priority)
  ) {
    return res.status(400).json({
      error: 'Invalid priority'
    });
  }

  const ticket = await Ticket.findByIdAndUpdate(
    req.params.id,
    { $set: updates },
    {
      returnDocument: 'after',
      runValidators: true
    }
  );

  if (!ticket) {
    return res.status(404).json({
      error: 'Ticket not found'
    });
  }

  res.json(ticket);
});

// DELETE ticket
tickets.delete('/:id', async (req, res) => {
  const ticket = await Ticket.findByIdAndDelete(
    req.params.id
  );

  if (!ticket) {
    return res.status(404).json({
      error: 'Ticket not found'
    });
  }

  res.status(204).send();
});

// Handle database errors
tickets.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation failed'
    });
  }

  console.error(error.message);

  res.status(500).json({
    error: 'Internal server error'
  });
});