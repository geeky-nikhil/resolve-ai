import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';

process.env.APP_ORIGIN = 'http://127.0.0.1:5173';

test('Health endpoint remains public', async () => {
  const res = await request(app)
    .get('/health')
    .expect(200);

  assert.equal(res.body.status, 'ok');
});

test('Profile requires authentication', async () => {
  const res = await request(app)
    .get('/api/auth/me')
    .expect(401);

  assert.equal(res.body.error, 'Unauthorized');
});

test('Ticket collection requires authentication', async () => {
  await request(app)
    .get('/api/tickets')
    .expect(401);
});

test('Ticket creation requires authentication', async () => {
  await request(app)
    .post('/api/tickets')
    .send({})
    .expect(401);
});

test('Login requires a trusted origin', async () => {
  await request(app)
    .post('/api/auth/login')
    .send({})
    .expect(403);
});

test('Trusted origin reaches login validation', async () => {
  await request(app)
    .post('/api/auth/login')
    .set('Origin', process.env.APP_ORIGIN)
    .send({})
    .expect(400);
});

test('Unknown endpoint returns 404', async () => {
  await request(app)
    .get('/unknown-route')
    .expect(404);
});
