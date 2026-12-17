import { SESSION_LIFETIME_MS } from './authConfig.js';

export { SESSION_LIFETIME_MS };

export const REFRESH_COOKIE_NAME = 'resolve_refresh';

export function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: !['development', 'test'].includes(
      process.env.NODE_ENV
    ),
    sameSite: 'strict',
    path: '/api/auth'
  };
}

export function clearRefreshCookie(res) {
  res.clearCookie(
    REFRESH_COOKIE_NAME,
    refreshCookieOptions()
  );
}
