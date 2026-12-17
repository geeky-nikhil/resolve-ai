import { rotateRefresh } from '../services/rotationService.js';

import {
  REFRESH_COOKIE_NAME,
  refreshCookieOptions,
  clearRefreshCookie
} from '../config/cookies.js';

import {
  ACCESS_TOKEN_LIFETIME_SECONDS
} from '../config/authConfig.js';

export async function refresh(req, res) {
  res.set('Cache-Control', 'no-store');

  try {
    const result = await rotateRefresh(
      req.cookies?.[REFRESH_COOKIE_NAME]
    );

    res.cookie(
      REFRESH_COOKIE_NAME,
      result.refreshCookie,
      {
        ...refreshCookieOptions(),
        expires: result.expiresAt
      }
    );

    res.status(200).json({
      accessToken: result.accessToken,
      expiresIn: ACCESS_TOKEN_LIFETIME_SECONDS
    });
  } catch (error) {
    if (error.status === 401) {
      clearRefreshCookie(res);
    }

    throw error;
  }
}
