import { z } from 'zod';
import { HttpError } from '../middleware/errorHandler.js';

const title = z.string().trim().min(1).max(120);
const description = z.string().max(2000).trim().min(1);

export const createSchema = z.object({
  title,
  description
}).strict();

export const updateSchema = z.object({
  title: title.optional(),
  description: description.optional(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH']).optional()
}).strict().refine(
  data => Object.keys(data).length > 0,
  { message: 'At least one field is required' }
);

export const querySchema = z.object({
  status: z.enum([
    'OPEN',
    'IN_PROGRESS',
    'RESOLVED'
  ]).optional()
});

export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return next(new HttpError(400, 'Invalid ' + source));
    }

    res.locals[source] = result.data;
    next();
  };
}

export function validateId(req, res, next, id) {
  if (!/^[a-fA-F0-9]{24}$/.test(id)) {
    return next(new HttpError(400, 'Invalid ticket ID'));
  }

  next();
}
