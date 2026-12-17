import { ticketRepository } from '../repositories/ticketRepository.js';
import { HttpError } from '../middleware/errorHandler.js';

function requireTicket(ticket) {
  if (!ticket) {
    throw new HttpError(404, 'Ticket not found');
  }

  return ticket;
}

export const ticketService = {
  async create(data) {
    return ticketRepository.create(data);
  },

  async findAll(status) {
    const filter = status ? { status } : {};
    return ticketRepository.findAll(filter);
  },

  async findById(id) {
    const ticket = await ticketRepository.findById(id);
    return requireTicket(ticket);
  },

  async update(id, data) {
    const ticket = await ticketRepository.update(id, data);
    return requireTicket(ticket);
  },

  async remove(id) {
    const ticket = await ticketRepository.remove(id);
    return requireTicket(ticket);
  }
};
