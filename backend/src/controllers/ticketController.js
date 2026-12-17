import { ticketService } from '../services/ticketService.js';

export async function createTicket(req, res) {
  const ticket = await ticketService.create(res.locals.body);
  res.status(201).json(ticket);
}

export async function getTickets(req, res) {
  const tickets = await ticketService.findAll(
    res.locals.query.status
  );

  res.json(tickets);
}

export async function getTicket(req, res) {
  const ticket = await ticketService.findById(req.params.id);
  res.json(ticket);
}

export async function updateTicket(req, res) {
  const ticket = await ticketService.update(
    req.params.id,
    res.locals.body
  );

  res.json(ticket);
}

export async function deleteTicket(req, res) {
  await ticketService.remove(req.params.id);
  res.status(204).send();
}
