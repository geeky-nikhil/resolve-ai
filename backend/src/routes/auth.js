import {
  sendVerification,
  verifyEmail
} from '../controllers/verificationController.js';

import { logout, logoutAll } from '../controllers/logoutController.js';
import { refresh } from '../controllers/refreshController.js';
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

import { requireAuth } from '../middleware/auth.js';
import { requireTrustedOrigin } from '../middleware/trustedOrigin.js';
import { getProfile } from '../controllers/profileController.js';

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
  requireTrustedOrigin,
  loginLimiter,
  validateAuth(loginSchema),
  login
);

auth.get(
  '/me',
  requireAuth,
  getProfile
);

const refreshLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false
});

auth.post(
  '/refresh',
  requireTrustedOrigin,
  refreshLimiter,
  refresh
);

auth.post(
  '/logout',
  requireTrustedOrigin,
  requireAuth,
  logout
);

auth.post(
  '/logout-all',
  requireTrustedOrigin,
  requireAuth,
  logoutAll
);

const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many verification requests'
  }
});

auth.post(
  '/verification/request',
  requireTrustedOrigin,
  requireAuth,
  verificationLimiter,
  sendVerification
);

auth.post(
  '/verification/confirm',
  requireTrustedOrigin,
  requireAuth,
  verificationLimiter,
  verifyEmail
);
