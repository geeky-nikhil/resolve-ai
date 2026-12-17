import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

import {
  validateAuthConfig,
  ACCESS_TOKEN_LIFETIME_SECONDS,
  SESSION_LIFETIME_MS
} from '../src/config/authConfig.js';

test('Access token lifetime is ten minutes', () => {
  assert.equal(ACCESS_TOKEN_LIFETIME_SECONDS, 600);
});

test('Session lifetime is seven days', () => {
  assert.equal(SESSION_LIFETIME_MS, 604800000);
});

test('Valid local configuration is accepted', () => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.NODE_ENV = 'development';
  process.env.APP_ORIGIN = 'http://127.0.0.1:5173';

  assert.doesNotThrow(() => validateAuthConfig());
});

test('Missing application origin is rejected', () => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  delete process.env.APP_ORIGIN;

  assert.throws(() => validateAuthConfig());
});

test('Production requires HTTPS origin', () => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.NODE_ENV = 'production';
  process.env.APP_ORIGIN = 'http://localhost:5173';

  assert.throws(() => validateAuthConfig());
});
