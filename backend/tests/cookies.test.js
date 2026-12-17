import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  refreshCookieOptions,
  SESSION_LIFETIME_MS,
  REFRESH_COOKIE_NAME
} from '../src/config/cookies.js';

test('Cookie is HttpOnly', () => {
  const options = refreshCookieOptions();

  assert.equal(options.httpOnly, true);
});

test('Cookie uses strict SameSite policy', () => {
  const options = refreshCookieOptions();

  assert.equal(options.sameSite, 'strict');
});

test('Cookie path is restricted to auth routes', () => {
  const options = refreshCookieOptions();

  assert.equal(options.path, '/api/auth');
});

test('Production cookie requires HTTPS', () => {
  const previous = process.env.NODE_ENV;

  try {
    process.env.NODE_ENV = 'production';

    assert.equal(refreshCookieOptions().secure, true);
  } finally {
    if (previous === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previous;
    }
  }
});

test('Session lifetime is seven days', () => {
  assert.equal(SESSION_LIFETIME_MS, 604800000);
});

test('Cookie has the expected configuration name', () => {
  assert.equal(REFRESH_COOKIE_NAME, 'resolve_refresh');
});
