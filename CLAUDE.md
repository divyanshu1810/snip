# Snip — Microservices URL Shortener Developer Guide (CLAUDE.md)

This guide helps AI agents and developers build, run, test, and style the Snip URL shortener.

## Build and Run Commands

### Backend Java Services (Spring Boot, gRPC)
- **Compile and package all jars**: `mvn clean package -DskipTests` (run in the root directory, required before rebuilding Docker containers)

### Frontend Client (Next.js 16)
- **Run dev server**: `npm run dev` (run inside `client/` directory)
- **Build production app**: `npm run build` (run inside `client/` directory)
- **Lint code**: `npm run lint` (run inside `client/` directory)

### Infrastructure & Docker Compose
- **Build and start stack**: `docker compose up --build -d`
- **Stop stack**: `docker compose down`
- **Verify running containers**: `docker compose ps`

## Project Structure & Architecture

```
├── client/                 # Next.js 16 frontend console application
├── api-gateway/            # Spring WebFlux edge API gateway (REST-to-gRPC proxy, Edge Auth check, Rate Limiter)
├── auth-service/           # Spring Boot gRPC service validating JWT signatures & registering users
├── read-service/           # Spring Boot gRPC service optimizing short code read redirects (Redis LRU cache)
├── write-service/          # Spring Boot gRPC service handling write/delete options & Snowflake IDs
├── common/                 # Base62 and Snowflake generator utilities
├── proto/                  # Protobuf 3 API definitions (auth, url_read, url_write)
├── init-db.sql             # PostgreSQL schema layout (mounted to postgres container initialization)
└── docker-compose.yml      # Orchestrates databases, cache, and microservices
```

## Key Feature Workflows

### QR Click Tracking
* Redirect requests to `/shortCode?qr=true` or `/shortCode?source=qr` trigger the gateway to identify them as QR clicks.
* The gateway calls `TrackClickRequest` passing `is_qr = true` to the gRPC write service asynchronously.
* The write-service increments both total `click_count` and `qr_click_count` fields in PostgreSQL.
