import { Router } from 'express';

import {
  createTicket,
  getTickets,
  getTicket,
  updateTicket,
  deleteTicket
} from '../controllers/ticketController.js';

import {
  validate,
  validateId,
  createSchema,
  updateSchema,
  querySchema
} from '../validators/ticketValidator.js';

export const tickets = Router();

tickets.param('id', validateId);

tickets.get('/', validate(querySchema, 'query'), getTickets);

tickets.get('/:id', getTicket);

tickets.post('/', validate(createSchema), createTicket);

tickets.patch('/:id', validate(updateSchema), updateTicket);

tickets.delete('/:id', deleteTicket);
