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

---

## Week 2 - Authentication and Tenant Security

### Day 1 - Registration and identity

Implemented user registration, organization creation,
membership management and Argon2id password hashing.

### Day 2 - Login and JWT

Implemented login, signed access tokens, database-backed
sessions and login rate limiting.

### Day 3 - Authentication middleware

Implemented protected routes, authenticated identity,
trusted-origin validation and session checks.

### Day 4 - Refresh token management

Implemented refresh token rotation, cookie configuration,
session expiry and server-side revocation.

### Day 5 - Authorization and multi-tenancy

Implemented role-based authorization, organization-scoped
ticket access, ownership, assignments, resolution,
messaging and membership invitations.

### Day 6 - Email verification and logout

Implemented verification challenges, keyed OTP digests,
expiry, attempt limits, resend cooldown, logout,
logout-all and local SMTP integration testing.

### Recorded testing milestones

| Milestone | Passing tests |
|---|---:|
| Week 1 release | 21 |
| Registration | 29 |
| Login | 36 |
| Authentication middleware | 49 |
| Refresh rotation | 73 |
| Authorization and tenancy | 96 |
| Verification configuration | 101 |
| Verification and SMTP checkpoint | 116 |

The 116-test checkpoint completed in 7258.8972 ms.
The standalone SMTP delivery test completed in 211.0221 ms.

### Engineering decisions

- Separate authentication and authorization.
- Store password hashes using Argon2id.
- Use short-lived access tokens.
- Maintain server-side session state.
- Store refresh credential digests.
- Bind ticket access to organization and ownership.
- Use separate JWT and verification secrets.
- Keep development and test databases isolated.

### Problems encountered

- Local SMTP service was unavailable on port 1025.
- Added a temporary SMTP server for automated testing.
- Existing ticket fixtures required authenticated identities.
- Email verification required verified test fixtures.
- PowerShell displayed encoding artifacts for test symbols.
- Git reported Windows line-ending conversion warnings.

### Remaining work

- Further concurrency and authorization regression coverage.
- Production email infrastructure.
- Database optimization and pagination.
- Production monitoring.

### Next milestone

Week 3 - Database engineering and TypeScript.
