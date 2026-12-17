import 'dotenv/config';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { randomUUID, randomBytes } from 'node:crypto';

import { app } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Organization } from '../src/models/Organization.js';
import { Membership } from '../src/models/Membership.js';
import { Invitation } from '../src/models/Invitation.js';
import { Session } from '../src/models/Session.js';
import { Ticket } from '../src/models/Ticket.js';

const uri = process.env.MONGO_TEST_URI;
const origin = 'http://127.0.0.1:5173';
const runId = randomUUID();

const userIds = [];
const orgIds = [];

let admin;
let customer;
let agent;
let otherAdmin;

async function createUser(label) {
  const email = label + runId + '@example.com';
  const password = randomUUID();

  const res = await request(app)
    .post('/api/auth/register')
    .send({
      email,
      password,
      orgName: label + runId
    })
    .expect(201);

  const id = res.body.user.id;
  const orgId = res.body.organization.id;

  userIds.push(id);

  // Verified tenant fixture
  await User.updateOne(
    { _id: id },
    { $set: { verifiedAt: new Date() } }
  );
  orgIds.push(orgId);

  return { id, email, password, orgId };
}

async function login(user, orgId) {
  const res = await request(app)
    .post('/api/auth/login')
    .set('Origin', origin)
    .send({
      email: user.email,
      password: user.password,
      orgId
    })
    .expect(200);

  return request.agent(app)
    .set('Authorization', 'Bearer ' + res.body.accessToken);
}

before(async () => {
  if (
    uri !== 'mongodb://127.0.0.1:27017/resolve_ai_test' ||
    uri === process.env.MONGO_URI
  ) {
    throw new Error('Unsafe test database');
  }

  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.APP_ORIGIN = origin;

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000
  });

  admin = await createUser('admin');
  customer = await createUser('customer');
  agent = await createUser('agent');
  otherAdmin = await createUser('other');

  await Membership.create({
    userId: customer.id,
    orgId: admin.orgId,
    role: 'CUSTOMER'
  });

  await Membership.create({
    userId: agent.id,
    orgId: admin.orgId,
    role: 'AGENT'
  });

  admin.api = await login(admin, admin.orgId);
  customer.api = await login(customer, admin.orgId);
  agent.api = await login(agent, admin.orgId);
  otherAdmin.api = await login(otherAdmin, otherAdmin.orgId);
});

after(async () => {
  try {
    if (mongoose.connection.name === 'resolve_ai_test') {
      await Ticket.deleteMany({
        orgId: { $in: orgIds },
        createdBy: { $in: userIds }
      });

      await Invitation.deleteMany({
        orgId: { $in: orgIds }
      });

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

async function createTicket() {
  const res = await customer.api
    .post('/api/tickets')
    .send({
      title: 'Permission test',
      description: 'Day 5 integration test'
    })
    .expect(201);

  return res.body;
}

test('Created ticket has correct organization', async () => {
  const ticket = await createTicket();
  assert.equal(ticket.orgId, admin.orgId);
});

test('Created ticket has correct owner', async () => {
  const ticket = await createTicket();
  assert.equal(ticket.createdBy, customer.id);
});

test('Customer can retrieve own ticket', async () => {
  const ticket = await createTicket();

  const res = await customer.api
    .get('/api/tickets/' + ticket._id)
    .expect(200);

  assert.equal(res.body._id, ticket._id);
});

test('Customer can edit own open ticket', async () => {
  const ticket = await createTicket();

  const res = await customer.api
    .patch('/api/tickets/' + ticket._id)
    .send({ title: 'Updated title' })
    .expect(200);

  assert.equal(res.body.title, 'Updated title');
});

test('Agent can view organization ticket queue', async () => {
  const ticket = await createTicket();

  const res = await agent.api
    .get('/api/tickets')
    .expect(200);

  assert.ok(res.body.some(t => t._id === ticket._id));

  assert.ok(res.body.every(t => t.orgId === admin.orgId));
});

test('Other organization has independent ticket list', async () => {
  await createTicket();

  const res = await otherAdmin.api
    .get('/api/tickets')
    .expect(200);

  assert.ok(
    res.body.every(t => t.orgId === otherAdmin.orgId)
  );
});

test('Admin assigns ticket to agent', async () => {
  const ticket = await createTicket();

  const res = await admin.api
    .post('/api/tickets/' + ticket._id + '/assign')
    .send({ userId: agent.id })
    .expect(200);

  assert.equal(res.body.assignedTo, agent.id);
  assert.equal(res.body.status, 'IN_PROGRESS');
});

test('Agent resolves ticket', async () => {
  const ticket = await createTicket();

  const res = await agent.api
    .post('/api/tickets/' + ticket._id + '/resolve')
    .send({})
    .expect(200);

  assert.equal(res.body.status, 'RESOLVED');
});

test('Customer adds message to own ticket', async () => {
  const ticket = await createTicket();

  const res = await customer.api
    .post('/api/tickets/' + ticket._id + '/messages')
    .send({ text: 'Please check my issue' })
    .expect(201);

  assert.equal(res.body.author, customer.id);
});

test('Agent can read ticket messages', async () => {
  const ticket = await createTicket();

  await customer.api
    .post('/api/tickets/' + ticket._id + '/messages')
    .send({ text: 'Sample message' })
    .expect(201);

  const res = await agent.api
    .get('/api/tickets/' + ticket._id + '/messages')
    .expect(200);

  assert.equal(res.body.length, 1);
  assert.equal(res.body[0].text, 'Sample message');
});

test('Administrator can delete ticket', async () => {
  const ticket = await createTicket();

  await admin.api
    .delete('/api/tickets/' + ticket._id)
    .expect(204);

  const saved = await Ticket.findOne({
    _id: ticket._id,
    orgId: admin.orgId
  });

  assert.equal(saved, null);
});

test('Membership invitation and acceptance workflow', async () => {
  const invitee = await createUser('invitee');

  const inviteeApi = await login(
    invitee,
    invitee.orgId
  );

  const invitation = await admin.api
    .post('/api/members/invite')
    .send({
      email: invitee.email,
      role: 'CUSTOMER'
    })
    .expect(201);

  const result = await inviteeApi
    .post(
      '/api/members/invitations/' +
      invitation.body.id +
      '/accept'
    )
    .send({})
    .expect(200);

  assert.equal(result.body.role, 'CUSTOMER');
  assert.equal(result.body.orgId, admin.orgId);

  const membership = await Membership.findOne({
    userId: invitee.id,
    orgId: admin.orgId
  });

  assert.ok(membership);
});

test('Administrator can update member role', async () => {
  const member = await createUser('rolechange');

  await Membership.create({
    userId: member.id,
    orgId: admin.orgId,
    role: 'CUSTOMER'
  });

  const res = await admin.api
    .patch('/api/members/' + member.id + '/role')
    .send({ role: 'AGENT' })
    .expect(200);

  assert.equal(res.body.role, 'AGENT');
});
