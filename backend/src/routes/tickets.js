
import { Router } from 'express';
import { randomUUID } from 'node:crypto';

export const tickets = Router();

const ticketRecords = [];

// GET: Retrieve all tickets or filter by status
tickets.get('/', (req, res) => {
  const { status } = req.query;

  const allowedStatuses = [
    'OPEN',
    'IN_PROGRESS',
    'RESOLVED'
  ];

  if (status !== undefined) {
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        error: 'Invalid status'
      });
    }

    const filteredTickets = ticketRecords.filter(
      (ticket) => ticket.status === status
    );

    return res.json(filteredTickets);
  }

  res.json(ticketRecords);
});

// GET: Retrieve one ticket by ID
tickets.get('/:id', (req, res) => {
  const ticket = ticketRecords.find(
    (item) => item.id === req.params.id
  );

  if (!ticket) {
    return res.status(404).json({ error: 'Ticket not found' });
  }

  res.json(ticket);
});

// POST: Create a new ticket
tickets.post('/', (req, res) => {
  const { title, description } = req.body ?? {};

  if (
    typeof title !== 'string' ||
    !title.trim() ||
    title.trim().length > 120 ||
    typeof description !== 'string' ||
    !description.trim() ||
    description.length > 2000
  ) {
    return res.status(400).json({ error: 'Invalid ticket' });
  }

  const newTicket = {
    id: randomUUID(),
    title: title.trim(),
    description: description.trim(),
    status: 'OPEN',
    priority: 'NORMAL'
  };

  ticketRecords.push(newTicket);
  res.status(201).json(newTicket);
});

// PATCH: Update allowed ticket fields
tickets.patch('/:id', (req, res) => {
  const ticket = ticketRecords.find(
    (item) => item.id === req.params.id
  );

  if (!ticket) {
    return res.status(404).json({
      error: 'Ticket not found'
    });
  }

  const updates = req.body ?? {};
  const fields = Object.keys(updates);
  const allowedFields = ['title', 'description', 'priority'];

  // Reject empty updates and unknown fields
  if (
    fields.length === 0 ||
    fields.some((field) => !allowedFields.includes(field))
  ) {
    return res.status(400).json({
      error: 'Invalid update fields'
    });
  }

  // Validate title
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

  // Validate description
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

  // Validate priority
  if (
    'priority' in updates &&
    !['LOW', 'NORMAL', 'HIGH'].includes(updates.priority)
  ) {
    return res.status(400).json({
      error: 'Invalid priority'
    });
  }

  // Apply changes only after all validations pass
  if ('title' in updates) {
    ticket.title = updates.title.trim();
  }

  if ('description' in updates) {
    ticket.description = updates.description.trim();
  }

  if ('priority' in updates) {
    ticket.priority = updates.priority;
  }

  res.json(ticket);
});

// DELETE: Remove a ticket
tickets.delete('/:id', (req, res) => {
  const index = ticketRecords.findIndex(
    (item) => item.id === req.params.id
  );

  if (index === -1) {
    return res.status(404).json({ error: 'Ticket not found' });
  }

  ticketRecords.splice(index, 1);

  res.status(204).send();
});
