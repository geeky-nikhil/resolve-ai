import { ticketService } from '../services/ticketService.js';
import { HttpError } from '../middleware/errorHandler.js';
import { z } from 'zod';

function parse(schema, body) {
  const result = schema.strict().safeParse(body);

  if (!result.success) {
    throw new HttpError(400, 'Invalid request body');
  }

  return result.data;
}

export async function createTicket(req, res) {
  const ticket = await ticketService.create(
    req.auth,
    res.locals.body
  );

  res.status(201).json(ticket);
}

export async function getTickets(req, res) {
  const tickets = await ticketService.findAll(
    req.auth,
    res.locals.query.status
  );

  res.json(tickets);
}

export async function getTicket(req, res) {
  const ticket = await ticketService.findById(
    req.auth,
    req.params.id
  );

  res.json(ticket);
}

export async function updateTicket(req, res) {
  const ticket = await ticketService.update(
    req.auth,
    req.params.id,
    res.locals.body
  );

  res.json(ticket);
}

export async function deleteTicket(req, res) {
  await ticketService.remove(req.auth, req.params.id);
  res.status(204).send();
}

export async function assignTicket(req, res) {
  const data = parse(
    z.object({
      userId: z.string().regex(/^[a-fA-F0-9]{24}$/)
    }),
    req.body
  );

  const ticket = await ticketService.assign(
    req.auth,
    req.params.id,
    data.userId
  );

  res.json(ticket);
}

export async function resolveTicket(req, res) {
  parse(z.object({}), req.body ?? {});

  const ticket = await ticketService.resolve(
    req.auth,
    req.params.id
  );

  res.json(ticket);
}

export async function addMessage(req, res) {
  const data = parse(
    z.object({
      text: z.string().trim().min(1).max(2000)
    }),
    req.body
  );

  const ticket = await ticketService.addMessage(
    req.auth,
    req.params.id,
    data.text
  );

  res.status(201).json(ticket.messages.at(-1));
}

export async function getMessages(req, res) {
  const ticket = await ticketService.findById(
    req.auth,
    req.params.id
  );

  res.json(ticket.messages);
}
