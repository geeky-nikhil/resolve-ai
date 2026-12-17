import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  requireRole,
  ticketScope
} from '../src/middleware/authorization.js';

const admin = {
  userId: 'admin-user',
  orgId: 'organization-A',
  role: 'ADMIN'
};

const agent = {
  userId: 'agent-user',
  orgId: 'organization-A',
  role: 'AGENT'
};

const customer = {
  userId: 'customer-user',
  orgId: 'organization-A',
  role: 'CUSTOMER'
};

test('Admin scope is organization restricted', () => {
  assert.deepEqual(ticketScope(admin), {
    orgId: admin.orgId
  });
});

test('Agent scope is organization restricted', () => {
  assert.deepEqual(ticketScope(agent), {
    orgId: agent.orgId
  });
});

test('Customer scope includes ownership', () => {
  assert.deepEqual(ticketScope(customer), {
    orgId: customer.orgId,
    createdBy: customer.userId
  });
});

test('Different organizations produce different scopes', () => {
  const other = {
    ...admin,
    orgId: 'organization-B'
  };

  assert.notDeepEqual(
    ticketScope(admin),
    ticketScope(other)
  );
});

test('Missing authentication context is rejected', () => {
  assert.throws(
    () => ticketScope(null),
    error => error.status === 403
  );
});

test('Unknown role is rejected', () => {
  assert.throws(
    () => ticketScope({
      ...customer,
      role: 'UNKNOWN'
    }),
    error => error.status === 403
  );
});

test('Admin passes admin-only policy', () => {
  let allowed = false;

  requireRole('ADMIN')(
    { auth: admin },
    {},
    () => { allowed = true; }
  );

  assert.equal(allowed, true);
});

test('Agent cannot perform admin-only operation', () => {
  assert.throws(
    () => requireRole('ADMIN')(
      { auth: agent }, {}, () => {}
    ),
    error => error.status === 403
  );
});

test('Customer cannot perform staff operation', () => {
  assert.throws(
    () => requireRole('ADMIN', 'AGENT')(
      { auth: customer }, {}, () => {}
    ),
    error => error.status === 403
  );
});

test('Agent passes staff authorization', () => {
  let allowed = false;

  requireRole('ADMIN', 'AGENT')(
    { auth: agent },
    {},
    () => { allowed = true; }
  );

  assert.equal(allowed, true);
});
