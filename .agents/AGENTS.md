# Snip Workspace AI Agent Instructions (AGENTS.md)

This rules file guides AI coding agents in maintaining architectural alignment, styling standards, and system compatibility.

## Tech Stack & Architecture Constraints
1. **gRPC Protocol Safety**: Any modifications to the data layer of URLs or authentication MUST first be added to the protobuf files under `proto/src/main/proto/`. The gRPC code should be built using Maven before coding changes in client/gateway applications.
2. **Spring Boot Entities**: Ensure `write-service` and `read-service` JPA Entity models are kept in sync when adding columns. The read-service models represent a read-only view of the data.
3. **Database Schema updates**: Update `init-db.sql` in tandem with Java code changes so new docker environments bootstrap correctly.
4. **Local Configuration environment**: Always preserve `BASE_URL: http://localhost:8080` in local docker configuration templates. Do not promote local environment paths to production URLs (like `snip.io`) within docker templates.

## Frontend Next.js Guidelines
1. **Hydration and SSR Compatibility**: Perform library imports like `qrcode` dynamically inside `useEffect` loops to prevent SSR mismatch warnings.
2. **SEO Guidelines**: Export structured route layouts containingcanonical references, description tags, and title formatting rules.
3. **Visual Aesthetics**: Preserve visual cues (glassmorphic styling, HSL tailwinds, responsive layouts) and ensure interactive items maintain unique, descriptive identifiers (`id=""`) for automated browser testing compatibility.
