import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';

import {
  register,
  login
} from '../controllers/authController.js';

import {
  registerSchema,
  loginSchema,
  validateAuth
} from '../validators/authValidator.js';

export const auth = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many attempts. Try again later.'
  }
});

auth.post(
  '/register',
  validateAuth(registerSchema),
  register
);

auth.post(
  '/login',
  loginLimiter,
  validateAuth(loginSchema),
  login
);
