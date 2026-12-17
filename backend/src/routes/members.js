import { Router } from 'express';
import { z } from 'zod';

import {
  inviteMember,
  acceptInvitation,
  changeRole
} from '../services/membershipService.js';

import { requireRole } from '../middleware/authorization.js';
import { HttpError } from '../middleware/errorHandler.js';
import { Invitation } from '../models/Invitation.js';

export const members = Router();

const roleSchema = z.enum(['AGENT', 'CUSTOMER']);

const idSchema = z.string().regex(/^[a-fA-F0-9]{24}$/);

function parse(schema, input) {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new HttpError(400, 'Invalid input');
  }

  return result.data;
}

members.post(
  '/invite',
  requireRole('ADMIN'),
  async (req, res) => {
    const data = parse(
      z.object({
        email: z.string().trim().toLowerCase().email().max(254),
        role: roleSchema
      }).strict(),
      req.body
    );

    const result = await inviteMember(
      req.auth,
      data.email,
      data.role
    );

    res.status(201).json(result);
  }
);

members.get('/invitations', async (req, res) => {
  const invitations = await Invitation.find({
    userId: req.auth.userId,
    expiresAt: { $gt: new Date() }
  }).select('orgId role expiresAt');

  res.json(invitations);
});

members.post('/invitations/:id/accept', async (req, res) => {
  const id = parse(idSchema, req.params.id);

  const result = await acceptInvitation(req.auth, id);

  res.json(result);
});

members.patch(
  '/:id/role',
  requireRole('ADMIN'),
  async (req, res) => {
    const userId = parse(idSchema, req.params.id);

    const data = parse(
      z.object({
        role: roleSchema
      }).strict(),
      req.body
    );

    const result = await changeRole(
      req.auth,
      userId,
      data.role
    );

    res.json(result);
  }
);
