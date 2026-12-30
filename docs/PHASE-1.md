# Phase 1 — authentication and API foundation

This is a review branch for the original team hackathon project, not a production release.

## Implemented
- Protected React routes and dedicated sign-in route.
- In-memory access tokens, HTTP-only refresh cookie, matching refresh endpoint and shared in-flight rotation.
- Server-side access verification, authenticated profile endpoint, logout revocation of refresh tokens, independent JWT signing secrets, and no shared judge login.
- Signup ID allocation serialized using the existing PostgreSQL schema (no database migration).
- Resume upload authentication, owner identity from the authenticated account, PDF-only limit, upstream timeout and configurable API URL.
- Configurable allowed origins and HTTPS cookie flags.

## Local setup
Use Node 22 and the existing PostgreSQL schema. Never use a production database for development. In `server/.env` configure:
- `DATABASE_URL`: private development database connection string.
- `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET`: different random values, at least 32 characters each.
- `CLIENT_ORIGINS=http://localhost:5173`
- `PORT=5000`
- `PYTHON_AI_URL`: development ATS adapter service URL (see limitation below).

In `client/.env`: `VITE_API_URL=http://localhost:5000/api` and `VITE_SOCKET_URL=http://localhost:5000`.
Run `npm ci` in both directories; `npm test` and `npm start` in server, `npm run dev` in client.

For a deployment prefer same-site HTTPS frontend/API domains. For separate sites, set exact allowed origin(s), `NODE_ENV=production`, and `COOKIE_SAME_SITE=none`; browser third-party cookie restrictions can still prevent refresh. Rotate any previously committed credentials before deployment. Do not add real secrets to Git.

## Release blockers / next phases
- The ATS Python service currently exposes JSON POST /analyze, while the existing Node upload adapter expects multipart POST /extract-resume. Reconcile contracts, job descriptions, PDF extraction and schemas before claiming functional ATS integration; validate with real sample resumes and display actual results (not sample data).
- Socket interview session ownership, input validation, persistent history and Python answer-evaluation contract require a separate coordinated phase. Existing socket endpoints are not production-safe; keep the service private until addressed.
- Add auth throttling, database-backed integration tests, full frontend build/CI, verify database TLS configuration and schema constraints, then redesign dashboard, resume results and interview experience.
- Current refresh token storage uses the original single-token-per-user schema; multi-device/session families and immediate revocation of all previously issued access tokens require a schema migration.
- No database writes or deployment performed by this phase.
