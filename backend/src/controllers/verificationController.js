import { z } from 'zod';

import {
  requestVerification,
  confirmVerification
} from '../services/otp.js';

import { HttpError } from '../middleware/errorHandler.js';

const confirmationSchema = z.object({
  challengeId: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/)
}).strict();

export async function sendVerification(req, res) {
  const result = await requestVerification(
    req.auth.userId
  );

  res.set('Cache-Control', 'no-store');
  res.status(202).json(result);
}

export async function verifyEmail(req, res) {
  const result = confirmationSchema.safeParse(req.body);

  if (!result.success) {
    throw new HttpError(400, 'Invalid verification input');
  }

  await confirmVerification(
    req.auth.userId,
    result.data.challengeId,
    result.data.code
  );

  res.set('Cache-Control', 'no-store');
  res.status(204).send();
}
