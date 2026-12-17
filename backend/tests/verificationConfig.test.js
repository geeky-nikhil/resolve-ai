import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  verificationPolicy
} from '../src/config/verification.js';

test('Verification code length is six digits', () => {
  assert.equal(verificationPolicy.codeLength, 6);
});

test('Verification expiry is five minutes', () => {
  assert.equal(verificationPolicy.expiryMs, 300000);
});

test('Verification attempt limit is five', () => {
  assert.equal(verificationPolicy.maxAttempts, 5);
});

test('Resend cooldown is sixty seconds', () => {
  assert.equal(verificationPolicy.resendCooldownMs, 60000);
});

test('Verification policy is immutable', () => {
  assert.ok(Object.isFrozen(verificationPolicy));
});
