# ResolveAI

A customer support ticket management platform being developed
with Node.js, Express.js and MongoDB.

## Current release

v0.2.0 - Authentication and Tenant Security

## Week 2 - Authentication and tenant security

### Identity and authentication

- Registration and organization creation
- Argon2id password hashing
- JWT access tokens with a ten-minute lifetime
- Seven-day database-backed sessions
- Refresh token rotation
- HttpOnly refresh cookies
- Logout and logout-all
- Email verification using six-digit codes
- Login and verification rate limiting

### Authorization

- ADMIN, AGENT and CUSTOMER roles
- Organization-scoped ticket operations
- Customer ticket ownership
- Membership invitations and acceptance
- Member role management
- Ticket assignment and resolution
- Ticket messaging

### Authentication endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register account |
| POST | /api/auth/login | Authenticate |
| GET | /api/auth/me | Retrieve identity |
| POST | /api/auth/refresh | Rotate refresh credential |
| POST | /api/auth/logout | End current session |
| POST | /api/auth/logout-all | End account sessions |
| POST | /api/auth/verification/request | Request email verification |
| POST | /api/auth/verification/confirm | Confirm verification |

### Access requirements

Ticket and membership endpoints require authentication
and a verified email address.

Protected API requests use a Bearer access token.
Browser authentication operations use trusted-origin validation.

### Additional configuration

Configure the following environment variables locally.

- JWT_SECRET
- OTP_SECRET
- APP_ORIGIN
- NODE_ENV
- MONGO_URI
- MONGO_TEST_URI

JWT_SECRET and OTP_SECRET must be independently generated.
Each secret uses 32 random bytes encoded as hexadecimal.

Never commit the local .env file.

### Email delivery

Local SMTP delivery uses 127.0.0.1 on port 1025.
Interactive development requires a running local SMTP service.

The automated email integration test starts its own temporary
SMTP server. Keep port 1025 available during testing.

### Current limitations

- Local email delivery only
- No production deployment
- No production monitoring
- Ticket pagination is pending
- Further concurrency and authorization regression coverage is planned

## Week 1 - Backend foundations

The following sections document the original backend milestone.
The authentication requirements above apply to current ticket APIs.

## Implemented features

- RESTful ticket CRUD APIs
- MongoDB persistence
- Mongoose schema validation
- Zod request validation
- Status-based filtering
- Layered backend architecture
- Centralized error handling
- Automated integration testing

## Technology stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | HTTP server and routing |
| MongoDB | Persistent document storage |
| Mongoose | Object document mapping |
| Zod | Request validation |
| Supertest | HTTP integration testing |
| Node Test Runner | Automated test execution |

## Architecture

Client -> Routes -> Validation -> Controller
-> Service -> Repository -> MongoDB

Errors are handled through centralized Express middleware.

## Project structure

    backend/
      src/
        config/
        controllers/
        middleware/
        models/
        repositories/
        routes/
        services/
        validators/
        app.js
        server.js
      tests/
        ticket.test.js
      .env.example

## Local setup

Prerequisites include Node.js 24, npm and a running
local MongoDB server.

```powershell
git clone https://github.com/geeky-nikhil/resolve-ai.git
cd resolve-ai/backend
npm ci
Copy-Item .env.example .env
npm run dev

```

## Environment configuration

    PORT=3000
    HOST=127.0.0.1
    MONGO_URI=mongodb://127.0.0.1:27017/resolve_ai
    MONGO_TEST_URI=mongodb://127.0.0.1:27017/resolve_ai_test

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Health check |
| GET | /api/tickets | List tickets |
| GET | /api/tickets/:id | Retrieve ticket |
| POST | /api/tickets | Create ticket |
| PATCH | /api/tickets/:id | Update ticket |
| DELETE | /api/tickets/:id | Delete ticket |
| GET | /api/tickets?status=OPEN | Filter tickets |

## Create ticket example

```json
{
  "title": "Unable to login",
  "description": "Customer cannot access account"
}
```

## Update ticket example

```json
{
  "priority": "HIGH"
}
```

## Testing

Run npm test from the backend directory.

21 automated tests covering CRUD, validation,
filtering, error handling and database integration.

## Limitations

- Authentication and authorization pending.
- Tenant isolation pending.
- Pagination pending.
- AI functionality planned.
- Local development release.

## Roadmap

- Authentication and tenant security
- TypeScript migration
- React frontend
- Redis and background processing
- AI-powered retrieval
- Evaluation and deployment
