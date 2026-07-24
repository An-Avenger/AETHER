# AETHER application platform

The React simulator is served independently from a FastAPI service. `VITE_API_URL` identifies
the API origin; all browser requests go through `src/services/apiClient.js`, which attaches a
short-lived bearer token, rotates refresh tokens after a 401, and reports meaningful failures.

The FastAPI scientific engine remains responsible for deterministic physics, neural inference,
and AI integration. SQLAlchemy adds the application layer on PostgreSQL: users own simulations,
and refresh sessions make logout and rotation revocable. Alembic migration `0001_identity`
creates the normalized, indexed schema.

Authentication uses Argon2 password hashes and JWTs. Access tokens last 15 minutes by default;
refresh tokens are persisted, single-use, and expire after 14 days. Administrator-only user APIs
use an explicit role dependency. Simulation CRUD is owner-scoped and supports pagination and
searching.

Run locally with `Copy-Item backend/.env.example backend/.env`, set a unique `JWT_SECRET_KEY`,
then `docker compose up --build`. The backend container applies `alembic upgrade head` before
starting. OpenAPI is published at `/api/docs`.

Production controls include restrictive configurable CORS and trusted hosts, input constraints,
SQLAlchemy parameterization, rate limiting, structured logs with request IDs, gzip, and response
security headers. No runtime default credential is shipped.
