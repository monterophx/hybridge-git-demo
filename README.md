# Hybridge Blog API

[![Status](https://img.shields.io/badge/status-production-success)]()
[![Node](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)]()
[![Express](https://img.shields.io/badge/express-4.x-000000?logo=express&logoColor=white)]()
[![License](https://img.shields.io/badge/license-MIT-blue)]()

> **Production URL:** https://hybridge-blog-rest-api.vercel.app
> **Health check:** https://hybridge-blog-rest-api.vercel.app/health

---

## 1. Project

**Hybridge Blog API** — a production REST API that manages the two core entities of a blogging
platform: **authors** and **posts**, related one-to-many through `authorId`.

Built as the deliverable for the *Backend / Deployment & DevOps* module at Hybridge Education.

---

## 2. Description

A complete, deployable HTTP service — not a demo endpoint. It ships with:

- **Full CRUD** for `authors` and `posts` (`GET`, `POST`, `PATCH`, `DELETE`).
- **Relational integrity** — every post belongs to an existing author; deleting an author that
  still owns posts is rejected with `409` unless `?cascade=true` is passed.
- **Layered architecture** — routes → controllers → services → data. No business logic in routes.
- **Exhaustive validation** — required fields, types, lengths, email format, unknown fields,
  malformed JSON, non-numeric IDs and non-existent foreign keys, all returning field-level detail.
- **Production hardening** — `helmet`, `cors`, rate limiting, request correlation IDs, structured
  logging, a global error middleware and graceful shutdown.
- **Uniform response envelope** so every client parses one shape.
- **A real smoke-test suite** (`npm test`) that fires actual HTTP requests against any environment.

---

## 3. Architecture

Clean separation of responsibilities. Each layer only knows about the one directly beneath it,
so the persistence layer can be swapped (in-memory → PostgreSQL/Supabase) by editing a single file.

```
HTTP request
    │
    ▼
┌──────────────────────────────────────────────────────────────┐
│  Middleware pipeline                                         │
│  helmet → cors → requestId → logger → rateLimit →            │
│  contentType → express.json()                                │
└──────────────────────────────────────────────────────────────┘
    │
    ▼
  Routes ──▶ Controllers ──▶ Validators
                   │
                   ▼
               Services  ← business rules, relational integrity
                   │
                   ▼
              Data store  ← Collection API (find/insert/update/remove)
                   │
                   ▼
          notFound → errorHandler → HTTP response
```

```
.
├── api/
│   └── index.js                    # Serverless entry point (Vercel)
├── src/
│   ├── server.js                   # HTTP listener + graceful shutdown
│   ├── app.js                      # Express app factory (middleware + routes)
│   ├── config/
│   │   └── env.js                  # Centralised, env-var-driven configuration
│   ├── routes/
│   │   ├── index.js                # /api resource index
│   │   ├── system.routes.js        # /  and  /health
│   │   ├── authors.routes.js       # /api/authors
│   │   └── posts.routes.js         # /api/posts
│   ├── controllers/
│   │   ├── system.controller.js
│   │   ├── authors.controller.js   # HTTP in / HTTP out only
│   │   └── posts.controller.js
│   ├── services/
│   │   ├── authors.service.js      # Business rules
│   │   └── posts.service.js        # Business rules + authorId relationship
│   ├── data/
│   │   ├── store.js                # Datastore abstraction (Collection API)
│   │   └── seed.js                 # Deterministic seed data
│   ├── middleware/
│   │   ├── requestId.js            # X-Request-Id correlation
│   │   ├── requestLogger.js        # morgan access logs
│   │   ├── rateLimiter.js          # express-rate-limit
│   │   ├── contentType.js          # Enforces application/json on writes
│   │   ├── notFound.js             # Unmatched route → 404
│   │   └── errorHandler.js         # Global error middleware
│   ├── validators/
│   │   ├── validation.utils.js     # Dependency-free validation engine
│   │   ├── authors.validator.js
│   │   └── posts.validator.js
│   └── utils/
│       ├── ApiError.js             # Error with HTTP status + code + details
│       ├── httpResponse.js         # ok / created / noContent / collection
│       └── asyncHandler.js         # Async error forwarding
├── scripts/
│   └── smoke-test.js               # End-to-end HTTP test suite
├── vercel.json                     # Serverless deployment config
├── render.yaml                     # Render Blueprint (alternative platform)
├── .env.example
└── package.json
```

### Persistence

The datastore lives behind a small `Collection` API (`find`, `findById`, `insert`, `update`,
`remove`) in `src/data/store.js`. The current implementation is **in-memory with deterministic
seed data** — chosen deliberately: it demonstrates the complete CRUD surface with zero external
credentials and zero deployment risk, which is exactly what this activity requires.

Because services never touch the storage engine directly, migrating to PostgreSQL/Supabase means
rewriting `store.js` alone — routes, controllers, validators and services stay untouched.

> On a serverless platform, writes live for the lifetime of the warm instance and the dataset is
> re-seeded on a cold start. Reads and the full CRUD lifecycle behave identically in both modes.

---

## 4. Technologies

| Layer            | Technology                                   |
| ---------------- | -------------------------------------------- |
| Runtime          | Node.js ≥ 18                                  |
| Framework        | Express.js 4                                  |
| Language         | JavaScript (CommonJS)                        |
| Security         | helmet, cors, express-rate-limit             |
| Observability    | morgan, structured JSON logs, X-Request-Id   |
| Format           | REST / JSON                                  |
| Deployment       | Vercel (serverless) · Render Blueprint ready |
| Version control  | Git + GitHub                                 |

Zero runtime dependencies beyond those five packages — validation, error handling and the data
layer are written from scratch.

---

## 5. Endpoints

Base URL: `https://hybridge-blog-rest-api.vercel.app`

### System

| Method | Path      | Description                        | Success |
| ------ | --------- | ---------------------------------- | ------- |
| GET    | `/`       | API discovery document             | 200     |
| GET    | `/health` | Liveness/readiness probe + metrics | 200     |
| GET    | `/api`    | Resource index                     | 200     |

### Authors

| Method | Path                | Description                | Success | Errors             |
| ------ | ------------------- | -------------------------- | ------- | ------------------ |
| GET    | `/api/authors`      | List authors               | 200     | —                  |
| GET    | `/api/authors/:id`  | Get one author             | 200     | 400, 404           |
| POST   | `/api/authors`      | Create author              | 201     | 400, 409, 415      |
| PATCH  | `/api/authors/:id`  | Partially update an author | 200     | 400, 404, 409, 415 |
| DELETE | `/api/authors/:id`  | Delete an author           | 204     | 400, 404, 409      |

Query parameters — `GET /api/authors`

| Param    | Type   | Description                       |
| -------- | ------ | --------------------------------- |
| `search` | string | Case-insensitive name/email match |

`DELETE /api/authors/:id?cascade=true` also removes every post owned by that author.

### Posts

| Method | Path              | Description              | Success | Errors        |
| ------ | ----------------- | ------------------------ | ------- | ------------- |
| GET    | `/api/posts`      | List posts               | 200     | 400           |
| GET    | `/api/posts/:id`  | Get one post             | 200     | 400, 404      |
| POST   | `/api/posts`      | Create post              | 201     | 400, 415      |
| PATCH  | `/api/posts/:id`  | Partially update a post  | 200     | 400, 404, 415 |
| DELETE | `/api/posts/:id`  | Delete a post            | 204     | 400, 404      |

Query parameters — `GET /api/posts`

| Param       | Type            | Description                   |
| ----------- | --------------- | ----------------------------- |
| `authorId`  | integer         | Only posts by this author     |
| `published` | `true`/`false`  | Filter by publication state   |
| `tag`       | string          | Posts containing this tag     |
| `search`    | string          | Match against title + content |

### Data model

```jsonc
// Author
{
  "id": 1,                 // integer, auto-increment, read-only
  "name": "string",        // required, 2–120 chars
  "email": "string",       // required, valid + unique
  "bio": "string",         // optional, ≤ 500 chars
  "postCount": 2,          // computed, read-only
  "createdAt": "ISO-8601", // read-only
  "updatedAt": "ISO-8601"  // read-only
}

// Post
{
  "id": 1,                 // integer, auto-increment, read-only
  "title": "string",       // required, 3–200 chars
  "content": "string",     // required, 10–10000 chars
  "authorId": 1,           // required, must reference an existing author
  "tags": ["string"],      // optional, ≤ 10 items, default []
  "published": false,      // optional boolean, default false
  "author": { },           // computed projection, read-only
  "createdAt": "ISO-8601", // read-only
  "updatedAt": "ISO-8601"  // read-only
}
```

---

## 6. Request examples

```bash
BASE=https://hybridge-blog-rest-api.vercel.app

# Health
curl -s $BASE/health

# List
curl -s $BASE/api/authors
curl -s "$BASE/api/posts?published=true&authorId=1"

# Create an author
curl -s -X POST $BASE/api/authors \
  -H "Content-Type: application/json" \
  -d '{
        "name": "Javier Montero",
        "email": "javier@hybridge.education",
        "bio": "Backend & DevOps"
      }'

# Create a post owned by author 1
curl -s -X POST $BASE/api/posts \
  -H "Content-Type: application/json" \
  -d '{
        "title": "Desplegando en producción",
        "content": "Del npm init al health check verde.",
        "authorId": 1,
        "tags": ["devops", "deploy"],
        "published": true
      }'

# Partial update
curl -s -X PATCH $BASE/api/posts/1 \
  -H "Content-Type: application/json" \
  -d '{"published": false}'

# Delete
curl -s -i -X DELETE $BASE/api/posts/1
```

---

## 7. Response examples

**`GET /api/authors` → `200 OK`**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Javier Montero",
      "email": "javier.montero@hybridge.education",
      "bio": "Backend & DevOps student at Hybridge Education. Builds APIs that ship.",
      "createdAt": "2026-08-28T03:12:44.101Z",
      "updatedAt": "2026-08-28T03:12:44.101Z",
      "postCount": 2
    }
  ],
  "meta": { "count": 1 }
}
```

**`POST /api/posts` → `201 Created`**

```json
{
  "success": true,
  "data": {
    "id": 5,
    "title": "Desplegando en producción",
    "content": "Del npm init al health check verde.",
    "authorId": 1,
    "tags": ["devops", "deploy"],
    "published": true,
    "createdAt": "2026-08-28T03:15:02.550Z",
    "updatedAt": "2026-08-28T03:15:02.550Z",
    "author": {
      "id": 1,
      "name": "Javier Montero",
      "email": "javier.montero@hybridge.education"
    }
  }
}
```

**`DELETE /api/posts/5` → `204 No Content`** *(empty body)*

**`GET /api/posts/999999` → `404 Not Found`**

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Post with id 999999 was not found"
  },
  "requestId": "7b1e0f7a-2a24-4a2e-9a3f-1f0a4b0f5c31",
  "timestamp": "2026-08-28T03:16:10.004Z"
}
```

**`POST /api/authors` without required fields → `400 Bad Request`**

```json
{
  "success": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "Invalid author payload",
    "details": [
      { "field": "email", "message": "\"email\" is required" }
    ]
  },
  "requestId": "c0a5e2ad-9d0a-4b1e-b2a1-6f3d0a7c9e12",
  "timestamp": "2026-08-28T03:16:41.882Z"
}
```

**Malformed JSON → `400 Bad Request`**

```json
{
  "success": false,
  "error": {
    "code": "INVALID_JSON",
    "message": "Malformed JSON in request body",
    "details": [{ "field": "body", "message": "Unexpected end of JSON input" }]
  }
}
```

**`GET /health` → `200 OK`**

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "Hybridge Blog API",
    "version": "1.0.0",
    "environment": "production",
    "uptimeSeconds": 12.44,
    "node": "v22.x",
    "datastore": { "type": "in-memory", "authors": 3, "posts": 4 },
    "memory": { "rssMb": 62.1, "heapUsedMb": 11.8 }
  }
}
```

---

## 8. HTTP status codes

| Code | When it is returned                                                                  |
| ---- | ------------------------------------------------------------------------------------ |
| 200  | `GET` and `PATCH` succeeded                                                          |
| 201  | `POST` created a resource (`Location` header points to it)                           |
| 204  | `DELETE` succeeded — no body                                                         |
| 400  | Validation failed, malformed JSON, non-numeric `:id`, unknown `authorId`, bad filters |
| 404  | The resource or the route does not exist                                             |
| 409  | Duplicate author email, or deleting an author that still owns posts                  |
| 413  | Request body over the configured size limit                                          |
| 415  | `Content-Type` is not `application/json` on a write request                          |
| 429  | Rate limit exceeded                                                                  |
| 500  | Unhandled server error (logged in full, never leaked to the client)                  |

Every error shares one shape:

```json
{ "success": false, "error": { "code": "...", "message": "...", "details": [] },
  "requestId": "...", "timestamp": "..." }
```

---

## 9. Run locally

```bash
git clone https://github.com/monterophx/hybridge-git-demo.git
cd hybridge-git-demo

npm install
cp .env.example .env        # optional — sane defaults are built in

npm start                   # http://localhost:3000
npm run dev                 # watch mode
```

Verify:

```bash
curl -s http://localhost:3000/health
npm test                    # full smoke suite against localhost
```

| Variable               | Default       | Purpose                     |
| ---------------------- | ------------- | --------------------------- |
| `PORT`                 | `3000`        | Listening port              |
| `HOST`                 | `0.0.0.0`     | Bind address                |
| `NODE_ENV`             | `development` | Runtime mode                |
| `CORS_ORIGIN`          | `*`           | Allowed origins (CSV)       |
| `RATE_LIMIT_WINDOW_MS` | `900000`      | Rate-limit window           |
| `RATE_LIMIT_MAX`       | `300`         | Requests per window per IP  |
| `LOG_FORMAT`           | auto          | `dev` / `combined` / `off`  |
| `JSON_BODY_LIMIT`      | `100kb`       | Max request body size       |

The server always binds `process.env.PORT || 3000` on `0.0.0.0`, which is what every PaaS expects.

---

## 10. Deploy

### Vercel (current production platform)

`api/index.js` exports the Express app as a Node serverless function and `vercel.json` rewrites
every path to it, so the routing table is identical to the local server.

```bash
npm i -g vercel
vercel link
vercel --prod
```

Or connect the GitHub repository in the Vercel dashboard — every push to `main` triggers a
production deployment automatically.

### Render (Blueprint included)

`render.yaml` is committed and ready:

| Setting       | Value         |
| ------------- | ------------- |
| Build command | `npm install` |
| Start command | `npm start`   |
| Health check  | `/health`     |
| Environment   | Node          |

Render Dashboard → **New → Blueprint** → select this repository → **Apply**.

### Any container platform

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ENV NODE_ENV=production PORT=3000 HOST=0.0.0.0
EXPOSE 3000
CMD ["npm", "start"]
```

### Post-deploy verification

```bash
npm test -- https://hybridge-blog-rest-api.vercel.app
# or
node scripts/smoke-test.js https://hybridge-blog-rest-api.vercel.app
```

The suite runs 42 assertions: system endpoints, collections, the complete CRUD lifecycle,
validation failures, 404 handling and security headers. It exits non-zero on any failure, so it
can gate a release in CI.

---

## 11. Production

| | |
| --------------- | -------------------------------------------------------------------- |
| **Production**  | https://hybridge-blog-rest-api.vercel.app                                  |
| **Health**      | https://hybridge-blog-rest-api.vercel.app/health                           |
| **Authors**     | https://hybridge-blog-rest-api.vercel.app/api/authors                      |
| **Posts**       | https://hybridge-blog-rest-api.vercel.app/api/posts                        |
| **Repository**  | https://github.com/monterophx/hybridge-git-demo                       |
| **Platform**    | Vercel — serverless Node.js, auto-deploy on push to `main`            |

---

## License

MIT © monterophx — Hybridge Education, Backend / Deployment & DevOps module.

---

## Verification log (production)

The suite in `scripts/smoke-test.js` was executed against the live deployment. Result: **49/49 passed**.

```
== 1. SYSTEM ==                       == 3. CRUD LIFECYCLE (production) ==
  PASS  GET /                -> 200     PASS  1) POST   /api/authors   -> 201
  PASS  GET /health          -> 200     PASS  2) GET    /api/authors/4 -> 200
== 2. COLLECTIONS ==                    PASS  3) PATCH  /api/authors/4 -> 200
  PASS  GET /api/authors     -> 200     PASS  4) POST   /api/posts     -> 201
  PASS  GET /api/posts       -> 200     PASS  5) GET    /api/posts/5   -> 200
  PASS  every post has authorId         PASS  6) PATCH  /api/posts/5   -> 200
                                        PASS  7) DELETE /api/posts/5   -> 204
== 4. VALIDATION & ERRORS ==            PASS  8) DELETE /api/authors/4 -> 204
  PASS  GET  /api/posts/999999   -> 404
  PASS  GET  /api/posts/abc      -> 400   == 5. SECURITY & FILTERS ==
  PASS  POST author w/o email    -> 400     PASS  helmet headers present
  PASS  POST bad email           -> 400     PASS  x-request-id echoed
  PASS  POST unknown authorId    -> 400     PASS  ratelimit headers present
  PASS  POST malformed JSON      -> 400     PASS  x-powered-by removed
  PASS  PATCH empty body         -> 400     PASS  ?published / ?authorId / ?tag
  PASS  DELETE /api/posts/999999 -> 404     PASS  invalid filter value -> 400
  PASS  GET  unknown route       -> 404
  PASS  DELETE author with posts -> 409   RESULT: 49 passed, 0 failed
  PASS  POST wrong Content-Type  -> 415
```
