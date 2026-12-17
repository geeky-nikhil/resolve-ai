import { registerUser } from '../services/authService.js';
import { loginUser } from '../services/loginService.js';

import {
  REFRESH_COOKIE_NAME,
  refreshCookieOptions
} from '../config/cookies.js';

export async function register(req, res) {
  const result = await registerUser(res.locals.body);

  res.status(201).json({
    message: 'Registration successful',
    ...result
  });
}

export async function login(req, res) {
  const {
    refreshCookie,
    sessionExpiresAt,
    accessToken,
    expiresIn,
    user,
    organization
  } = await loginUser(res.locals.body);

  res.cookie(
    REFRESH_COOKIE_NAME,
    refreshCookie,
    {
      ...refreshCookieOptions(),
      expires: sessionExpiresAt
    }
  );

  res.set('Cache-Control', 'no-store');

  res.status(200).json({
    message: 'Login successful',
    accessToken,
    expiresIn,
    user,
    organization
  });
}
