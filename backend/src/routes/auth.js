import { Router } from 'express';
import { register } from '../controllers/authController.js';
import {
  registerSchema,
  validateAuth
} from '../validators/authValidator.js';

export const auth = Router();

auth.post(
  '/register',
  validateAuth(registerSchema),
  register
);
