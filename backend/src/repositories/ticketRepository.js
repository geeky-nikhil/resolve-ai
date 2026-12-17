import { Ticket } from '../models/Ticket.js';

export const ticketRepository = {
  create: (data) => Ticket.create(data),

  findAll: (filter) =>
    Ticket.find(filter).sort({ createdAt: -1 }),

  findById: (id) => Ticket.findById(id),

  update: (id, data) =>
    Ticket.findByIdAndUpdate(
      id,
      { $set: data },
      {
        returnDocument: 'after',
        runValidators: true
      }
    ),

  remove: (id) => Ticket.findByIdAndDelete(id)
};
