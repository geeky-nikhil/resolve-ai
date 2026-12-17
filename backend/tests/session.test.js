import 'dotenv/config';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

import { Session } from '../src/models/Session.js';

import {
  findActiveSession,
  revokeSession
} from '../src/services/sessionService.js';

const uri = process.env.MONGO_TEST_URI;

const userId = new mongoose.Types.ObjectId();
const orgId = new mongoose.Types.ObjectId();

before(async () => {
  if (
    uri !== 'mongodb://127.0.0.1:27017/resolve_ai_test' ||
    uri === process.env.MONGO_URI
  ) {
    throw new Error('Unsafe test database');
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000
  });
});

after(async () => {
  try {
    if (mongoose.connection.name === 'resolve_ai_test') {
      await Session.deleteMany({ userId, orgId });
    }
  } finally {
    await mongoose.disconnect();
  }
});

async function createFixture(overrides = {}) {
  return Session.create({
    userId,
    orgId,
    expiresAt: new Date(Date.now() + 600000),
    ...overrides
  });
}

function context(session) {
  return {
    sessionId: session._id,
    userId,
    orgId
  };
}

test('Active session is available', async () => {
  const session = await createFixture();

  const result = await findActiveSession(context(session));

  assert.ok(result);
  assert.equal(String(result._id), String(session._id));
});

test('Expired session is unavailable', async () => {
  const session = await createFixture({
    expiresAt: new Date(Date.now() - 60000)
  });

  const result = await findActiveSession(context(session));

  assert.equal(result, null);
});

test('Revoked session is unavailable', async () => {
  const session = await createFixture({
    revokedAt: new Date()
  });

  const result = await findActiveSession(context(session));

  assert.equal(result, null);
});

test('Revocation updates session state', async () => {
  const session = await createFixture({
    currentHash: 'fixture-digest'
  });

  const result = await revokeSession(context(session));

  assert.equal(result.modifiedCount, 1);

  const saved = await Session.findById(session._id)
    .select('+currentHash');

  assert.ok(saved.revokedAt);
  assert.equal(saved.version, 1);
  assert.equal(saved.currentHash, null);
});

test('Repeated revocation is idempotent', async () => {
  const session = await createFixture();

  await revokeSession(context(session));

  const second = await revokeSession(context(session));

  assert.equal(second.modifiedCount, 0);

  const saved = await Session.findById(session._id);

  assert.equal(saved.version, 1);
});
