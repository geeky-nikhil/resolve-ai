import { ticketRepository as repo }
  from '../repositories/ticketRepository.js';

import { Membership }
  from '../models/Membership.js';

import { HttpError }
  from '../middleware/errorHandler.js';

function requireTicket(ticket) {
  if (!ticket) {
    throw new HttpError(404, 'Ticket not found');
  }

  return ticket;
}

function requireStaff(auth) {
  if (!['ADMIN', 'AGENT'].includes(auth.role)) {
    throw new HttpError(403, 'Forbidden');
  }
}

async function checkResult(auth, id, ticket) {
  if (ticket) return ticket;

  requireTicket(await repo.findById(auth, id));

  throw new HttpError(409, 'Operation not allowed in current state');
}

export const ticketService = {
  async create(auth, data) {
    return repo.create(auth, data);
  },

  async findAll(auth, status) {
    return repo.findAll(auth, status);
  },

  async findById(auth, id) {
    return requireTicket(
      await repo.findById(auth, id)
    );
  },

  async update(auth, id, data) {
    const conditions = {};

    if (auth.role === 'CUSTOMER') {
      if ('priority' in data) {
        throw new HttpError(403, 'Forbidden');
      }

      conditions.status = 'OPEN';
    }

    const ticket = await repo.update(
      auth, id, data, conditions
    );

    return checkResult(auth, id, ticket);
  },

  async remove(auth, id) {
    if (auth.role !== 'ADMIN') {
      throw new HttpError(403, 'Forbidden');
    }

    return requireTicket(
      await repo.remove(auth, id)
    );
  },

  async assign(auth, id, userId) {
    requireStaff(auth);

    requireTicket(await repo.findById(auth, id));

    const member = await Membership.exists({
      orgId: auth.orgId,
      userId,
      role: { $in: ['ADMIN', 'AGENT'] }
    });

    if (!member) {
      throw new HttpError(400, 'Invalid assignee');
    }

    const ticket = await repo.update(
      auth,
      id,
      {
        assignedTo: userId,
        status: 'IN_PROGRESS'
      },
      {
        status: { $ne: 'RESOLVED' }
      }
    );

    return checkResult(auth, id, ticket);
  },

  async resolve(auth, id) {
    requireStaff(auth);

    return requireTicket(
      await repo.update(auth, id, {
        status: 'RESOLVED'
      })
    );
  },

  async addMessage(auth, id, text) {
    const ticket = await repo.addMessage(
      auth, id, text
    );

    return checkResult(auth, id, ticket);
  }
};
