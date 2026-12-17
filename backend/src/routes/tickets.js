import { Router } from 'express';

import {
  createTicket,
  getTickets,
  getTicket,
  updateTicket,
  deleteTicket,
  assignTicket,
  resolveTicket,
  addMessage,
  getMessages
} from '../controllers/ticketController.js';

import {
  validate,
  validateId,
  createSchema,
  updateSchema,
  querySchema
} from '../validators/ticketValidator.js';

import {
  requireRole
} from '../middleware/authorization.js';

export const tickets = Router();

tickets.param('id', validateId);

tickets.get(
  '/',
  validate(querySchema, 'query'),
  getTickets
);

tickets.get('/:id', getTicket);

tickets.post(
  '/',
  validate(createSchema),
  createTicket
);

tickets.patch(
  '/:id',
  validate(updateSchema),
  updateTicket
);

tickets.delete(
  '/:id',
  requireRole('ADMIN'),
  deleteTicket
);

tickets.post(
  '/:id/assign',
  requireRole('ADMIN', 'AGENT'),
  assignTicket
);

tickets.post(
  '/:id/resolve',
  requireRole('ADMIN', 'AGENT'),
  resolveTicket
);

tickets.post('/:id/messages', addMessage);

tickets.get('/:id/messages', getMessages);
