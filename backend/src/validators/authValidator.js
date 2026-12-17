import { z } from 'zod';
import { HttpError } from '../middleware/errorHandler.js';

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(12).max(128),
  orgName: z.string().trim().min(1).max(100)
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(128),
  orgId: z.string().regex(/^[a-fA-F0-9]{24}$/)
}).strict();

export function validateAuth(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return next(
        new HttpError(400, 'Invalid request details')
      );
    }

    res.locals.body = result.data;
    next();
  };
}
