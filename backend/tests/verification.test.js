import 'dotenv/config';

import {
  test,
  before,
  after
} from 'node:test';

import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';

import {
  randomBytes,
  randomUUID
} from 'node:crypto';

import { app } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Session } from '../src/models/Session.js';
import { Membership } from '../src/models/Membership.js';
import { Organization } from '../src/models/Organization.js';
import { mail } from '../src/services/mail.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
process.env.OTP_SECRET = randomBytes(32).toString('hex');
process.env.APP_ORIGIN = 'http://127.0.0.1:5173';

const origin = process.env.APP_ORIGIN;
const uri = process.env.MONGO_TEST_URI;

const userIds = [];
const orgIds = [];

const sendURL = '/api/auth/verification/request';
const confirmURL = '/api/auth/verification/confirm';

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

  assert.equal(
    mongoose.connection.name,
    'resolve_ai_test'
  );
});

after(async () => {
  try {
    if (mongoose.connection.name === 'resolve_ai_test') {
      await Session.deleteMany({
        userId: { $in: userIds }
      });

      await Membership.deleteMany({
        userId: { $in: userIds }
      });

      await Organization.deleteMany({
        _id: { $in: orgIds }
      });

      await User.deleteMany({
        _id: { $in: userIds }
      });
    }
  } finally {
    await mongoose.disconnect();
  }
});

async function createAccount() {
  const email = randomUUID() + '@example.com';
  const password = randomUUID();
  const orgName = 'Verification-' + randomUUID();

  const res = await request(app)
    .post('/api/auth/register')
    .set('Origin', origin)
    .send({ email, password, orgName })
    .expect(201);

  const id = res.body.user.id;
  const orgId = res.body.organization.id;

  userIds.push(id);
  orgIds.push(orgId);

  return {
    id,
    email,
    password,
    orgId
  };
}

async function login(account) {
  const res = await request(app)
    .post('/api/auth/login')
    .set('Origin', origin)
    .send({
      email: account.email,
      password: account.password,
      orgId: account.orgId
    })
    .expect(200);

  const api = request.agent(app);

  api.set('Origin', origin);
  api.set(
    'Authorization',
    'Bearer ' + res.body.accessToken
  );

  return api;
}

async function verificationFixture(t) {
  const account = await createAccount();
  const api = await login(account);

  let deliveredCode;

  t.mock.method(mail, 'send', async (email, code) => {
    assert.equal(email, account.email);
    deliveredCode = code;
  });

  const res = await api
    .post(sendURL)
    .send({})
    .expect(202);

  assert.match(deliveredCode, /^\d{6}$/);

  return {
    account,
    api,
    code: deliveredCode,
    challengeId: res.body.challengeId,
    response: res
  };
}

test('Unverified account cannot access tickets', async () => {
  const account = await createAccount();
  const api = await login(account);

  await api.get('/api/tickets').expect(403);
});

test('Unverified account cannot access membership routes', async () => {
  const account = await createAccount();
  const api = await login(account);

  await api
    .get('/api/members/invitations')
    .expect(403);
});

test('Verification request delivers six-digit code privately', async (t) => {
  const fixture = await verificationFixture(t);

  assert.ok(fixture.challengeId);
  assert.equal(fixture.response.body.expiresIn, 300);

  assert.deepEqual(
    Object.keys(fixture.response.body).sort(),
    ['challengeId', 'expiresIn']
  );

  assert.equal(
    fixture.response.headers['cache-control'],
    'no-store'
  );
});

test('Verification stores digest and hides challenge', async (t) => {
  const fixture = await verificationFixture(t);

  const ordinary = await User.findById(
    fixture.account.id
  );

  assert.equal(ordinary.challenge, undefined);

  const saved = await User.findById(
    fixture.account.id
  ).select('+challenge');

  assert.equal(saved.challenge.attempts, 0);
  assert.match(saved.challenge.digest, /^[a-f0-9]{64}$/);
  assert.ok(saved.challenge.digest !== fixture.code);
});

test('Verification resend cooldown is enforced', async (t) => {
  const fixture = await verificationFixture(t);

  await fixture.api
    .post(sendURL)
    .send({})
    .expect(429);
});

test('Successful verification unlocks ticket access', async (t) => {
  const fixture = await verificationFixture(t);

  await fixture.api
    .post(confirmURL)
    .send({
      challengeId: fixture.challengeId,
      code: fixture.code
    })
    .expect(204);

  const saved = await User.findById(
    fixture.account.id
  ).select('+challenge');

  assert.ok(saved.verifiedAt);
  assert.equal(saved.challenge, undefined);

  await fixture.api
    .get('/api/tickets')
    .expect(200);
});

test('Expired verification challenge is unavailable', async (t) => {
  const fixture = await verificationFixture(t);

  await User.updateOne(
    { _id: fixture.account.id },
    {
      $set: {
        'challenge.expiresAt': new Date(Date.now() - 1000)
      }
    }
  );

  await fixture.api
    .post(confirmURL)
    .send({
      challengeId: fixture.challengeId,
      code: fixture.code
    })
    .expect(400);

  const user = await User.findById(fixture.account.id);

  assert.equal(user.verifiedAt, null);
});

test('Attempt limit prevents verification after exhaustion', async (t) => {
  const fixture = await verificationFixture(t);

  await User.updateOne(
    { _id: fixture.account.id },
    {
      $set: {
        'challenge.attempts': 5
      }
    }
  );

  await fixture.api
    .post(confirmURL)
    .send({
      challengeId: fixture.challengeId,
      code: fixture.code
    })
    .expect(400);

  const user = await User.findById(fixture.account.id);

  assert.equal(user.verifiedAt, null);
});

test('Malformed verification input returns 400', async () => {
  const account = await createAccount();
  const api = await login(account);

  await api
    .post(confirmURL)
    .send({})
    .expect(400);
});

test('Email delivery failure clears pending challenge', async (t) => {
  const account = await createAccount();
  const api = await login(account);

  t.mock.method(mail, 'send', async () => {
    throw new Error('Simulated delivery failure');
  });

  await api
    .post(sendURL)
    .send({})
    .expect(503);

  const saved = await User.findById(
    account.id
  ).select('+challenge');

  assert.equal(saved.challenge, undefined);
  assert.equal(saved.verifiedAt, null);
});

test('Logout revokes current session and clears cookie', async () => {
  const account = await createAccount();
  const api = await login(account);

  const res = await api
    .post('/api/auth/logout')
    .send({})
    .expect(204);

  const cookies = res.headers['set-cookie'] ?? [];

  assert.ok(
    cookies.some(cookie =>
      cookie.startsWith('resolve_refresh=;') &&
      cookie.includes('Path=/api/auth')
    )
  );

  const active = await Session.countDocuments({
    userId: account.id,
    revokedAt: null
  });

  assert.equal(active, 0);
});

test('Logout-all revokes both account sessions', async () => {
  const account = await createAccount();

  const first = await login(account);
  await login(account);

  const beforeCount = await Session.countDocuments({
    userId: account.id,
    revokedAt: null
  });

  assert.equal(beforeCount, 2);

  await first
    .post('/api/auth/logout-all')
    .send({})
    .expect(204);

  const remaining = await Session.countDocuments({
    userId: account.id,
    revokedAt: null
  });

  assert.equal(remaining, 0);

  const revoked = await Session.find({
    userId: account.id
  }).select('+currentHash');

  assert.equal(revoked.length, 2);

  for (const session of revoked) {
    assert.ok(session.revokedAt);
    assert.equal(session.currentHash, null);
  }
});

test('Logout requires authentication', async () => {
  await request(app)
    .post('/api/auth/logout')
    .set('Origin', origin)
    .send({})
    .expect(401);
});

test('Verification request requires authentication', async () => {
  await request(app)
    .post(sendURL)
    .set('Origin', origin)
    .send({})
    .expect(401);
});

test('Verified account retains verification timestamp', async (t) => {
  const fixture = await verificationFixture(t);

  await fixture.api
    .post(confirmURL)
    .send({
      challengeId: fixture.challengeId,
      code: fixture.code
    })
    .expect(204);

  const saved = await User.findById(
    fixture.account.id
  ).select('+challenge');

  assert.ok(saved.verifiedAt instanceof Date);
  assert.equal(saved.challenge, undefined);
});

test('Logout-all requires authentication', async () => {
  await request(app)
    .post('/api/auth/logout-all')
    .set('Origin', origin)
    .send({})
    .expect(401);
});

test('Verification confirmation requires authentication', async () => {
  await request(app)
    .post(confirmURL)
    .set('Origin', origin)
    .send({})
    .expect(401);
});

test('Unverified account can access own profile', async () => {
  const account = await createAccount();
  const api = await login(account);

  const result = await api
    .get('/api/auth/me')
    .expect(200);

  assert.equal(result.body.userId, account.id);
});
