# ResolveAI Learning Log

## Week 1 - Backend Foundations

### Day 1
Environment setup, Git, npm and client-server architecture.

### Day 2
Express server, middleware, asynchronous JavaScript
and application configuration.

### Day 3
REST APIs, in-memory CRUD, validation, filtering,
HTTP status codes and idempotency.

### Day 4
MongoDB, Mongoose, schemas and persistent storage.
Verified data persistence after application restart.

### Day 5
Layered architecture, controllers, services,
repositories, Zod and centralized error handling.

### Day 6
Supertest, Node Test Runner, isolated test database,
mocking and integration testing.

## Verified results

- Tests: 21
- Passed: 21
- Failed: 0
- Duration: 1501.0155 ms
- Intentional assertion failure verified.
- Database persistence verified.

## Engineering decisions

- Separate application configuration and startup.
- Persistent database storage.
- Request validation before database operations.
- Centralized error handling.
- Isolated development and test databases.

## Remaining risks

- Missing authentication and tenant isolation.
- Unbounded ticket listing.
- Concurrent update conflicts.
- Missing production monitoring.

## Next milestone

Authentication and tenant security.
