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
process.env.APP_ORIGIN = 'http://127.0.0.1:5173';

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
    .set('Origin', process.env.APP_ORIGIN)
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
    .set('Origin', process.env.APP_ORIGIN)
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
    .set('Origin', process.env.APP_ORIGIN)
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
    .set('Origin', process.env.APP_ORIGIN)
    .send({})
    .expect(400);
});

test('Login rejects malformed organization ID', async () => {
  await request(app)
    .post(url)
    .set('Origin', process.env.APP_ORIGIN)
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
    .set('Origin', process.env.APP_ORIGIN)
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
    .set('Origin', process.env.APP_ORIGIN)
    .send({
      email: email.toUpperCase(),
      password,
      orgId
    })
    .expect(200);

  assert.equal(res.body.user.email, email);
});

test('Authenticated profile returns correct identity', async () => {
  const login = await request(app)
    .post(url)
    .set('Origin', process.env.APP_ORIGIN)
    .send({ email, password, orgId })
    .expect(200);

  const profile = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer ' + login.body.accessToken)
    .expect(200);

  assert.equal(profile.body.userId, userId);
  assert.equal(profile.body.orgId, orgId);
  assert.equal(profile.body.role, 'ADMIN');
});

test('Profile returns only approved public fields', async () => {
  const login = await request(app)
    .post(url)
    .set('Origin', process.env.APP_ORIGIN)
    .send({ email, password, orgId })
    .expect(200);

  const profile = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer ' + login.body.accessToken)
    .expect(200);

  assert.deepEqual(
    Object.keys(profile.body).sort(),
    ['orgId', 'role', 'userId']
  );

  assert.equal(profile.headers['cache-control'], 'no-store');
});

test('Login rejects untrusted origin', async () => {
  await request(app)
    .post(url)
    .set('Origin', 'https://untrusted.example')
    .send({})
    .expect(403);
});

test('Unavailable session returns unauthorized', async (t) => {
  const result = await request(app)
    .post(url)
    .set('Origin', process.env.APP_ORIGIN)
    .send({ email, password, orgId })
    .expect(200);

  t.mock.method(Session, 'findOne', () => ({
    lean: async () => null
  }));

  await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer ' + result.body.accessToken)
    .expect(401);
});

test('Session lookup requires active and unexpired session', async (t) => {
  const result = await request(app)
    .post(url)
    .set('Origin', process.env.APP_ORIGIN)
    .send({ email, password, orgId })
    .expect(200);

  const original = Session.findOne.bind(Session);

  let observedFilter;

  t.mock.method(Session, 'findOne', (filter) => {
    observedFilter = filter;
    return original(filter);
  });

  await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer ' + result.body.accessToken)
    .expect(200);

  assert.equal(observedFilter.revokedAt, null);
  assert.ok(observedFilter.expiresAt.$gt instanceof Date);
  assert.equal(observedFilter.userId, userId);
  assert.equal(observedFilter.orgId, orgId);
});

test('Database failure returns generic 500', async (t) => {
  const result = await request(app)
    .post(url)
    .set('Origin', process.env.APP_ORIGIN)
    .send({ email, password, orgId })
    .expect(200);

  t.mock.method(Session, 'findOne', () => {
    throw new Error('Simulated database unavailable');
  });

  const response = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer ' + result.body.accessToken)
    .expect(500);

  assert.deepEqual(response.body, {
    error: 'Internal server error'
  });
});

test('Login issues HttpOnly refresh cookie', async () => {
  const res = await request(app)
    .post(url)
    .set('Origin', process.env.APP_ORIGIN)
    .send({ email, password, orgId })
    .expect(200);

  const cookies = res.headers['set-cookie'] || [];

  const cookie = cookies.find(value =>
    value.startsWith('resolve_refresh=')
  );

  assert.ok(cookie);
  assert.ok(cookie.includes('HttpOnly'));
  assert.ok(cookie.includes('SameSite=Strict'));
  assert.ok(cookie.includes('Path=/api/auth'));
  assert.ok(cookie.includes('Expires='));
});

test('Login excludes refresh credentials from JSON', async () => {
  const res = await request(app)
    .post(url)
    .set('Origin', process.env.APP_ORIGIN)
    .send({ email, password, orgId })
    .expect(200);

  assert.deepEqual(
    Object.keys(res.body).sort(),
    [
      'accessToken',
      'expiresIn',
      'message',
      'organization',
      'user'
    ]
  );
});

test('Session stores refresh digest', async () => {
  const res = await request(app)
    .post(url)
    .set('Origin', process.env.APP_ORIGIN)
    .send({ email, password, orgId })
    .expect(200);

  const claims = verifyAccess(res.body.accessToken);

  const session = await Session.findById(claims.sid)
    .select('+currentHash');

  assert.ok(session);
  assert.ok(/^[a-f0-9]{64}$/.test(session.currentHash));

  const cookie = res.headers['set-cookie'].find(
    value => value.startsWith('resolve_refresh=')
  );

  const value = decodeURIComponent(
    cookie.split(';')[0].split('=')[1]
  );

  const [sessionId, secret] = value.split('.');
  const { createHash } = await import('node:crypto');

  const expected = createHash('sha256')
    .update(secret)
    .digest('hex');

  assert.ok(sessionId === claims.sid);
  assert.ok(session.currentHash === expected);
  assert.ok(session.currentHash !== secret);
});

test('New session has correct initial state', async () => {
  const res = await request(app)
    .post(url)
    .set('Origin', process.env.APP_ORIGIN)
    .send({ email, password, orgId })
    .expect(200);

  const claims = verifyAccess(res.body.accessToken);

  const session = await Session.findById(claims.sid);

  assert.equal(session.version, 0);
  assert.equal(session.revokedAt, null);
  assert.equal(session.currentHash, undefined);

  const remaining = session.expiresAt.getTime() - Date.now();

  assert.ok(remaining > 0);
  assert.ok(remaining <= 604800000);
});

test('Successful refresh rotates session', async () => {
  const agent = request.agent(app);

  const login = await agent
    .post(url)
    .set('Origin', process.env.APP_ORIGIN)
    .send({ email, password, orgId })
    .expect(200);

  const claims = verifyAccess(login.body.accessToken);

  const before = await Session.findById(claims.sid);

  const result = await agent
    .post('/api/auth/refresh')
    .set('Origin', process.env.APP_ORIGIN)
    .expect(200);

  const after = await Session.findById(claims.sid);

  assert.equal(after.version, before.version + 1);

  assert.equal(
    after.expiresAt.getTime(),
    before.expiresAt.getTime()
  );

  assert.equal(result.body.expiresIn, 600);

  const updatedClaims = verifyAccess(result.body.accessToken);

  assert.equal(updatedClaims.sub, userId);
  assert.equal(updatedClaims.org, orgId);
  assert.equal(updatedClaims.sid, claims.sid);
});

test('Refresh requires a cookie', async () => {
  await request(app)
    .post('/api/auth/refresh')
    .set('Origin', process.env.APP_ORIGIN)
    .expect(401);
});

test('Refresh requires trusted origin', async () => {
  await request(app)
    .post('/api/auth/refresh')
    .expect(403);
});

test('Refresh response excludes private session data', async () => {
  const agent = request.agent(app);

  await agent
    .post(url)
    .set('Origin', process.env.APP_ORIGIN)
    .send({ email, password, orgId })
    .expect(200);

  const result = await agent
    .post('/api/auth/refresh')
    .set('Origin', process.env.APP_ORIGIN)
    .expect(200);

  assert.deepEqual(
    Object.keys(result.body).sort(),
    ['accessToken', 'expiresIn']
  );

  assert.equal(
    result.headers['cache-control'],
    'no-store'
  );
});
