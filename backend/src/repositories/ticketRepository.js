import { Ticket } from '../models/Ticket.js';
import { ticketScope } from '../middleware/authorization.js';

export const ticketRepository = {
  create(auth, data) {
    return Ticket.create({
      title: data.title,
      description: data.description,
      orgId: auth.orgId,
      createdBy: auth.userId
    });
  },

  findAll(auth, status) {
    const filter = ticketScope(auth);

    if (status) {
      filter.status = status;
    }

    return Ticket.find(filter).sort({ createdAt: -1 });
  },

  findById(auth, id) {
    return Ticket.findOne({
      ...ticketScope(auth),
      _id: id
    });
  },

  update(auth, id, data, conditions = {}) {
    return Ticket.findOneAndUpdate(
      {
        ...conditions,
        ...ticketScope(auth),
        _id: id
      },
      { $set: data },
      {
        returnDocument: 'after',
        runValidators: true
      }
    );
  },

  remove(auth, id) {
    return Ticket.findOneAndDelete({
      ...ticketScope(auth),
      _id: id
    });
  },

  addMessage(auth, id, text) {
    return Ticket.findOneAndUpdate(
      {
        ...ticketScope(auth),
        _id: id,
        status: { $ne: 'RESOLVED' },
        'messages.99': { $exists: false }
      },
      {
        $push: {
          messages: {
            author: auth.userId,
            text,
            sentAt: new Date()
          }
        }
      },
      {
        returnDocument: 'after',
        runValidators: true
      }
    );
  }
};
