# Snip — Microservices URL Shortener

A production-grade, highly scalable URL shortener built with **Spring Boot 3**, **gRPC**, **PostgreSQL**, **Redis**, **Docker Compose**, and **Next.js 16**.

![Snip Dashboard](public/image.png)

---

## 1. System Architecture

Snip is designed around a decoupled, microservices architecture optimized for high-throughput reads (redirects) and distributed unique ID generation.

```
                  ┌───────────────────────┐
                  │   Client (Next.js)    │
                  └───────────┬───────────┘
                              │ HTTP (REST / Port 3000 -> 8080)
                              ▼
                  ┌───────────────────────┐
                  │      API Gateway      │
                  └──────┬────┬─────┬─────┘
            gRPC (9091)  │    │     │  gRPC (9093)
        ┌────────────────┘    │     └────────────────┐
        ▼                     ▼ gRPC (9092)          ▼
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│ Auth Service │      │ Read Service │      │ Write Service│
└──────┬───────┘      └──────┬───────┘      └──────┬───────┘
       │                     │                     │
       ├─────────── PostgreSQL (Postgres DB / Port 5432)
       │                     │                     │
       └─────────────── Redis Cache (Port 6379) ───┘
```

### 1.1 Microservices Components

1. **API Gateway (Port `8080`)**:
   - Built on **Spring WebFlux** (reactive, non-blocking).
   - Serves as the ingress point translating REST HTTP requests into high-performance gRPC payloads.
   - Enforces Redis-backed **Token Bucket Rate Limiting** (30 req/min anonymous, 100 req/min authenticated).
   - Intercepts requests needing authentication and calls the Auth Service to validate JWTs.
2. **Auth Service (Port `9091` / gRPC)**:
   - Manages user registration (passwords hashed using **BCrypt** with strength 12).
   - Issues **HMAC-SHA512 signed JWTs** (access token: 15 min, refresh token: 7 days).
   - Validates tokens and extracts user claims (ID, email).
3. **Read Service (Port `9092` / gRPC)**:
   - Optimized **hot path** for URL resolution.
   - Implements a **read-through cache** workflow: checks Redis first; falls back to PostgreSQL on a cache miss, then populates Redis.
   - Handles soft-deleted (`deleted = true`) and expired URLs (`expires_at < now`).
4. **Write Service (Port `9093` / gRPC)**:
   - Handles URL creation (`ShortenUrl`) and soft deletions (`DeleteUrl`).
   - Generates distributed **Snowflake IDs** and encodes them to **Base62** strings.
   - Performs **cache warming** (pre-populates Redis on creation) and **cache invalidation** (deletes key on deletion).
   - Handles **asynchronous click tracking** updates.

---

## 2. Core Workflows

### 2.1 Write Path: Shorten URL

When a user shortens a URL, the gateway authenticates the request, forwards the payload to `write-service`, creates the database entry, and pre-warms the Redis cache.

```
Client         API Gateway        Write Service          Database            Redis
  │                 │                   │                    │                 │
  ├─ POST /urls ───►│                   │                    │                 │
  │                 ├─ ShortenUrl() ───►│                    │                 │
  │                 │                   ├─ Generate ID ──────┼─────────────────┤
  │                 │                   ├─ Save URL ────────►│                 │
  │                 │                   ├─ SET url:{code} ───┼────────────────►│
  │                 │◄── ShortCode ─────┤                    │                 │
  │◄─ ShortLink ────┤                   │                    │                 │
```

### 2.2 Read Path: Redirect & Asynchronous Click Tracking

URL redirection uses a read-through cache setup. The API Gateway serves the redirect to the client immediately while triggering click tracking asynchronously in the background.

```
Client         API Gateway         Read Service            Redis            Write Service       Database
  │                 │                   │                    │                 │                   │
  ├─ GET /{code} ──►│                   │                    │                 │                   │
  │                 ├─ ResolveUrl() ───►│                    │                 │                   │
  │                 │                   ├─ GET url:{code} ──►│                 │                   │
  │                 │                   │◄─ [Cache Hit] ─────┤                 │                   │
  │                 │◄── Long URL ──────┤                    │                 │                   │
  │◄─ 302 Redirect ─┤                   │                    │                 │                   │
  │                 │                   │                    │                 │                   │
  │                 ├─ [Async Thread Pool] ─── TrackClick() ─────────────────► │                   │
  │                 │                   │                    │                 ├─ UPDATE count ─►  │
```

---

## 3. Technology Stack & Key Choices

| Component | Technology | Rationale |
|---|---|---|
| **API Edge** | Next.js 16 (Turbopack) | React-based server side rendering and visual routing. |
| **API Gateway** | Spring WebFlux | Reactive non-blocking I/O to handle high-concurrency requests. |
| **Inter-Service** | gRPC / Protobuf 3 | Compact binary serialization; substantially faster and lighter than REST JSON. |
| **ID Generator** | Snowflake ID Generator | Generates 64-bit time-ordered IDs with zero coordination between nodes. |
| **Short Codes** | Base62 encoding | Converts Snowflake IDs into compact alphanumeric strings (`[0-9a-zA-Z]`). |
| **Primary DB** | PostgreSQL 16 | ACID-compliant storage for users and URLs with indexing on short codes. |
| **Cache Store** | Redis 7 | Sub-millisecond read times; configured with `allkeys-lru` eviction policy. |

---

## 4. Database Schema

```sql
-- PostgreSQL Schema (initialized via init-db.sql)

CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    name            VARCHAR(255),
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS urls (
    id              BIGINT PRIMARY KEY,              -- Snowflake ID
    short_code      VARCHAR(11) UNIQUE NOT NULL,      -- Base62 shortcode
    long_url        TEXT NOT NULL,
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    click_count     BIGINT NOT NULL DEFAULT 0,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    expires_at      TIMESTAMP,
    deleted         BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_urls_short_code ON urls(short_code);
CREATE INDEX IF NOT EXISTS idx_urls_user_id ON urls(user_id);
```

---

## 5. Getting Started

### 5.1 Run using Docker Compose

Build the microservices JARs locally and start the entire stack:

```bash
# Compile and package all services
mvn clean package -DskipTests

# Start databases, cache, services, and gateway
docker compose up --build -d
```

### 5.2 Start Frontend Client

Run the Next.js client dev server on port `3000`:

```bash
cd client
npm install
npm run dev
```

Next.js automatically proxies `/api/*` and direct short links `/:shortCode` to the API gateway at `http://localhost:8080`.
