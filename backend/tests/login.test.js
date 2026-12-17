import 'dotenv/config';

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';

import { app } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Organization } from '../src/models/Organization.js';
import { Membership } from '../src/models/Membership.js';
import { Session } from '../src/models/Session.js';
import { verifyAccess } from '../src/services/accessToken.js';

const uri = process.env.MONGO_TEST_URI;
const email = `login-${randomUUID()}@example.com`;
const password = randomUUID();
const orgName = `LoginTest-${randomUUID()}`;

const url = '/api/auth/login';

let userId;
let orgId;

before(async () => {
  if (
    uri !== 'mongodb://127.0.0.1:27017/resolve_ai_test' ||
    uri === process.env.MONGO_URI
  ) {
    throw new Error('Unsafe test database');
  }

  process.env.JWT_SECRET =
    randomBytes(32).toString('hex');

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000
  });

  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password, orgName })
    .expect(201);

  userId = res.body.user.id;
  orgId = res.body.organization.id;
});

after(async () => {
  try {
    if (mongoose.connection.name === 'resolve_ai_test') {
      const user = await User.findOne({ email });

      if (user) {
        await Session.deleteMany({ userId: user._id });
        await Membership.deleteMany({ userId: user._id });
        await User.deleteOne({ _id: user._id });
      }

      await Organization.deleteMany({ name: orgName });
    }
  } finally {
    await mongoose.disconnect();
  }
});

test('Login returns a signed access token', async () => {
  const res = await request(app)
    .post(url)
    .send({ email, password, orgId })
    .expect(200);

  assert.equal(typeof res.body.accessToken, 'string');
  assert.equal(res.body.expiresIn, 600);
  assert.equal(res.body.user.id, userId);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.ok(!('passwordHash' in res.body.user));
  assert.ok(!('password' in res.body.user));
});

test('Access token contains expected claims', async () => {
  const res = await request(app)
    .post(url)
    .send({ email, password, orgId })
    .expect(200);

  const claims = verifyAccess(res.body.accessToken);

  assert.equal(claims.sub, userId);
  assert.equal(claims.org, orgId);
  assert.equal(claims.iss, 'resolve-ai');
  assert.equal(claims.aud, 'resolve-api');
  assert.equal(claims.exp - claims.iat, 600);

  assert.ok(claims.sid);
  assert.ok(!('password' in claims));
  assert.ok(!('passwordHash' in claims));
});

test('Login creates the correct database session', async () => {
  const res = await request(app)
    .post(url)
    .send({ email, password, orgId })
    .expect(200);

  const claims = verifyAccess(res.body.accessToken);
  const session = await Session.findById(claims.sid);

  assert.ok(session);
  assert.equal(String(session.userId), userId);
  assert.equal(String(session.orgId), orgId);
  assert.equal(session.revokedAt, null);
  assert.ok(session.expiresAt > new Date());
});

test('Login rejects missing fields', async () => {
  await request(app)
    .post(url)
    .send({})
    .expect(400);
});

test('Login rejects malformed organization ID', async () => {
  await request(app)
    .post(url)
    .send({
      email,
      password,
      orgId: 'invalid'
    })
    .expect(400);
});

test('Login rejects oversized password input', async () => {
  await request(app)
    .post(url)
    .send({
      email,
      password: 'A'.repeat(129),
      orgId
    })
    .expect(400);
});

test('Login accepts normalized email', async () => {
  const res = await request(app)
    .post(url)
    .send({
      email: email.toUpperCase(),
      password,
      orgId
    })
    .expect(200);

  assert.equal(res.body.user.email, email);
});
