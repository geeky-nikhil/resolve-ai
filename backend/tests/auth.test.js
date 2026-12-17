import 'dotenv/config';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';

import { app } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Organization } from '../src/models/Organization.js';
import { Membership } from '../src/models/Membership.js';
import { verifyPassword } from '../src/utils/password.js';

const url = '/api/auth/register';
const uri = process.env.MONGO_TEST_URI;
const runId = randomUUID();

const email = `test-${runId}@example.com`;
const password = randomUUID();
const orgName = `TestOrg-${runId}`;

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

  await Promise.all([
    User.init(),
    Organization.init(),
    Membership.init()
  ]);
});

after(async () => {
  try {
    if (mongoose.connection.name === 'resolve_ai_test') {
      const users = await User.find({
        email: { $in: [email, `other-${email}`] }
      });

      const organizations = await Organization.find({
        name: orgName
      });

      await Membership.deleteMany({
        userId: { $in: users.map(u => u._id) }
      });

      await Organization.deleteMany({
        _id: { $in: organizations.map(o => o._id) }
      });

      await User.deleteMany({
        _id: { $in: users.map(u => u._id) }
      });
    }
  } finally {
    await mongoose.disconnect();
  }
});

test('Registration creates user, organization and membership',
async () => {
  const res = await request(app)
    .post(url)
    .send({ email, password, orgName })
    .expect(201);

  assert.equal(res.body.user.email, email);
  assert.equal(res.body.organization.name, orgName);
  assert.equal(res.body.role, 'ADMIN');
  assert.equal(res.body.user.verifiedAt, null);

  assert.ok(!JSON.stringify(res.body).includes(password));
  assert.ok(!JSON.stringify(res.body).includes('passwordHash'));

  const user = await User.findById(
    res.body.user.id
  ).select('+passwordHash');

  assert.ok(user);
  assert.ok(user.passwordHash.startsWith('$argon2id$'));
  assert.ok(await verifyPassword(user.passwordHash, password));

  const membership = await Membership.findOne({
    userId: user._id,
    orgId: res.body.organization.id
  });

  assert.equal(membership.role, 'ADMIN');

  const org = await Organization.findById(
    res.body.organization.id
  );

  assert.equal(org.name, orgName);

  await request(app)
    .post(url)
    .send({
      email: email.toUpperCase(),
      password,
      orgName
    })
    .expect(409);

  assert.equal(
    await Organization.countDocuments({ name: orgName }),
    1
  );
});

test('Reject short password', async () => {
  await request(app)
    .post(url)
    .send({
      email: `other-${email}`,
      password: 'short',
      orgName
    })
    .expect(400);
});

test('Reject invalid email', async () => {
  await request(app)
    .post(url)
    .send({
      email: 'invalid-email',
      password,
      orgName
    })
    .expect(400);
});

test('Reject empty organization name', async () => {
  await request(app)
    .post(url)
    .send({
      email: `other-${email}`,
      password,
      orgName: '   '
    })
    .expect(400);
});

test('Reject caller supplied role', async () => {
  await request(app)
    .post(url)
    .send({
      email: `other-${email}`,
      password,
      orgName,
      role: 'ADMIN'
    })
    .expect(400);
});

test('Reject caller supplied organization ID', async () => {
  await request(app)
    .post(url)
    .send({
      email: `other-${email}`,
      password,
      orgName,
      orgId: new mongoose.Types.ObjectId().toString()
    })
    .expect(400);
});

test('Reject password exceeding 128 characters', async () => {
  await request(app)
    .post(url)
    .send({
      email: `other-${email}`,
      password: 'A'.repeat(129),
      orgName
    })
    .expect(400);
});

test('Reject missing registration fields', async () => {
  await request(app)
    .post(url)
    .send({})
    .expect(400);
});

