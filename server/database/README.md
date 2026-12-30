# Rebuild a dedicated HackaKnight database

The original teammate-owned Supabase project was reported deleted. This migration is a reconstruction from current application queries, not an exact recovered schema or backup. Old users, resume records and interview data are not included. If a backup exists, inspect it separately before any import.

1. Create a new Supabase project named `HackaKnight-DB` in your own account. Do not use LifeOS's database. Store the generated database password privately.
2. In the new project's SQL editor, run [bootstrap.sql](bootstrap.sql) (path from repository root: server/database/bootstrap.sql). This creates five tables, indexes, RLS protections and four fictional practice roles. No application accounts are seeded.
3. Run `server/database/verify.sql`. Expect five tables with RLS enabled and four clearly labeled demo roles. On a new empty project, the first role should have job ID 1.
4. Open Connect in this **new** Supabase project, select Session pooler on port 5432, copy its URI, and substitute the URL-encoded database password privately. The actual hostname and username depend on that project.
5. In Render's existing HackaKnight service, update only DATABASE_URL; preserve all existing environment variables, especially the JWT secrets. Save and deploy. No other service needs a change.
6. Check https://hackaknight.onrender.com/health/ready after deployment (requires the routing hotfix). Expect JSON status ready. Then check https://hacka-knight-six.vercel.app/auth and register your own account.

Use the PostgreSQL owner session pooler connection used by the existing application. Supabase Auth is not used for these accounts. No public Data API policies are created; this keeps the application tables private.

The upload and interview AI contracts and secure session ownership are not fixed by rebuilding the database. Job role matching and candidate statistics in the current UI include mock values; do not treat them as genuine recruitment metrics. This schema assumes numeric 0–100 ATS scores and JSON-shaped AI payloads, which must be validated when Phase 2 is implemented.
