# ResolveAI

A customer support ticket management platform being developed
with Node.js, Express.js and MongoDB.

## Current release

v0.1.0 - Backend Foundations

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
