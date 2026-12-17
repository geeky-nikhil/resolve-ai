import 'dotenv/config';
import {
  test,
  before,
  after
} from 'node:test';

import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

import { app } from '../src/app.js';
import { Ticket } from '../src/models/Ticket.js';
import { ticketService } from '../src/services/ticketService.js';

const uri = process.env.MONGO_TEST_URI;
const expectedUri = 'mongodb://127.0.0.1:27017/resolve_ai_test';

const url = '/api/tickets';
const runId = randomUUID();
const createdIds = [];

before(async () => {
  if (uri !== expectedUri || uri === process.env.MONGO_URI) {
    throw new Error('Refusing unsafe test database configuration');
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000
  });

  assert.equal(mongoose.connection.name, 'resolve_ai_test');

  console.log('Connected to isolated test database');
});

after(async () => {
  try {
    if (
      mongoose.connection.name === 'resolve_ai_test' &&
      createdIds.length > 0
    ) {
      await Ticket.deleteMany({
        _id: { $in: createdIds }
      });
    }
  } finally {
    await mongoose.disconnect();
  }
});

async function createFixture() {
  const response = await request(app)
    .post(url)
    .send({
      title: 'Test ticket ' + runId,
      description: 'Integration testing'
    });

  if (response.body._id) {
    createdIds.push(response.body._id);
  }

  assert.equal(response.status, 201);
  return response.body;
}

// 1. Health endpoint
test('Health endpoint returns 200', async () => {
  const res = await request(app)
    .get('/health')
    .expect(200);

  assert.equal(res.body.status, 'ok');
});

// 2. Create ticket
test('Create ticket with correct defaults', async () => {
  const ticket = await createFixture();

  assert.ok(ticket._id);
  assert.equal(ticket.status, 'OPEN');
  assert.equal(ticket.priority, 'NORMAL');
  assert.ok(ticket.createdAt);
});

// 3. Retrieve ticket
test('Retrieve ticket by ID', async () => {
  const ticket = await createFixture();

  const res = await request(app)
    .get(`${url}/${ticket._id}`)
    .expect(200);

  assert.equal(res.body._id, ticket._id);
  assert.equal(res.body.title, ticket.title);
});

// 4. List tickets
test('List contains created ticket', async () => {
  const ticket = await createFixture();

  const res = await request(app)
    .get(url)
    .expect(200);

  assert.ok(Array.isArray(res.body));

  assert.ok(
    res.body.some(item => item._id === ticket._id)
  );
});

// 5. Update priority
test('Update priority and preserve other fields', async () => {
  const ticket = await createFixture();

  const res = await request(app)
    .patch(`${url}/${ticket._id}`)
    .send({ priority: 'HIGH' })
    .expect(200);

  assert.equal(res.body.priority, 'HIGH');
  assert.equal(res.body.title, ticket.title);

  const saved = await Ticket.findById(ticket._id);
  assert.equal(saved.priority, 'HIGH');
});

// 6. Multiple field update
test('Update title and description', async () => {
  const ticket = await createFixture();

  const res = await request(app)
    .patch(`${url}/${ticket._id}`)
    .send({
      title: 'Updated title',
      description: 'Updated description'
    })
    .expect(200);

  assert.equal(res.body.title, 'Updated title');
  assert.equal(res.body.description, 'Updated description');
});

// 7. Filter
test('Filter tickets by status', async () => {
  const ticket = await createFixture();

  const res = await request(app)
    .get(`${url}?status=OPEN`)
    .expect(200);

  assert.ok(res.body.every(item => item.status === 'OPEN'));
  assert.ok(res.body.some(item => item._id === ticket._id));

  const resolved = await request(app)
    .get(`${url}?status=RESOLVED`)
    .expect(200);

  assert.ok(!resolved.body.some(item => item._id === ticket._id));
});

// 8. Invalid title
test('Reject empty title', async () => {
  await request(app)
    .post(url)
    .send({ title: '   ', description: 'Test' })
    .expect(400);
});

// 9. Missing description
test('Reject missing description', async () => {
  await request(app)
    .post(url)
    .send({ title: 'Test' })
    .expect(400);
});

// 10. Title length
test('Reject title exceeding 120 characters', async () => {
  await request(app)
    .post(url)
    .send({
      title: 'A'.repeat(121),
      description: 'Test'
    })
    .expect(400);
});

// 11. Description length
test('Reject description exceeding 2000 characters', async () => {
  await request(app)
    .post(url)
    .send({
      title: 'Test',
      description: 'A'.repeat(2001)
    })
    .expect(400);
});

// 12. Invalid priority
test('Reject invalid priority without partial update', async () => {
  const ticket = await createFixture();

  await request(app)
    .patch(`${url}/${ticket._id}`)
    .send({
      title: 'Should not change',
      priority: 'URGENT'
    })
    .expect(400);

  const saved = await Ticket.findById(ticket._id);

  assert.equal(saved.priority, 'NORMAL');
  assert.equal(saved.title, ticket.title);
});

// 13. Restricted field
test('Reject direct status modification', async () => {
  const ticket = await createFixture();

  await request(app)
    .patch(`${url}/${ticket._id}`)
    .send({ status: 'RESOLVED' })
    .expect(400);
});

// 14. Empty update
test('Reject empty PATCH request', async () => {
  const ticket = await createFixture();

  await request(app)
    .patch(`${url}/${ticket._id}`)
    .send({})
    .expect(400);
});

// 15. Invalid ObjectId
test('Reject malformed ticket ID', async () => {
  await request(app)
    .get(`${url}/invalid-id`)
    .expect(400);
});

// 16. Missing ticket
test('Return 404 for nonexistent ticket', async () => {
  const id = new mongoose.Types.ObjectId();

  await request(app)
    .get(`${url}/${id}`)
    .expect(404);
});

// 17. Invalid filter
test('Reject invalid status filter', async () => {
  await request(app)
    .get(`${url}?status=INVALID`)
    .expect(400);
});

// 18. Delete ticket
test('Delete ticket and verify repeated deletion', async () => {
  const ticket = await createFixture();

  await request(app)
    .delete(`${url}/${ticket._id}`)
    .expect(204);

  await request(app)
    .get(`${url}/${ticket._id}`)
    .expect(404);

  await request(app)
    .delete(`${url}/${ticket._id}`)
    .expect(404);
});

// 19. Malformed JSON
test('Reject malformed JSON', async () => {
  await request(app)
    .post(url)
    .set('Content-Type', 'application/json')
    .send('{"title":')
    .expect(400);
});

// 20. Unknown route
test('Unknown route returns 404', async () => {
  await request(app)
    .get('/unknown-route')
    .expect(404);
});

// 21. Internal error
test('Internal errors do not expose sensitive details', async (t) => {
  t.mock.method(ticketService, 'findAll', async () => {
    throw new Error('Private database failure details');
  });

  const res = await request(app)
    .get(url)
    .expect(500);

  assert.deepEqual(res.body, {
    error: 'Internal server error'
  });
});
