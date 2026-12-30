# HackaKnight production connection

Vercel: project root `client`; production URL https://hacka-knight-six.vercel.app.
Render: project root `server`; backend URL https://hackaknight.onrender.com.

Production browser REST calls use `/api` on the frontend. The Vercel rewrite proxies them to Render, so the refresh cookie remains on the frontend origin. WebSocket traffic connects directly to Render and starts only on the interview page. Local Vite development continues to use VITE_API_URL and VITE_SOCKET_URL.

## Database
Render's existing PostgreSQL URL failed DNS resolution. Open the original HackaKnight Supabase project, resume if paused and verify the existing tables before changing DATABASE_URL. Copy the project's **Session pooler** connection URI (port 5432) from Connect, with its actual database password URL-encoded as needed. Enter it in Render's Environment UI, never in Git or chat. Do not create or migrate tables until the existing database has been recovered. Do not use the LifeOS project.

Check /health (HTTP liveness) and /health/ready (database readiness, requires an actual successful SELECT 1). The latter returns 503 if the database is unavailable. Check /api/auth/refresh through Vercel without a session: expect JSON 401, not HTML or localhost connection errors. Complete signup/login verification using a dedicated account once database readiness succeeds.

The ATS and interview integration remains a separate release blocker; this hotfix is for production routing and database diagnostics only.
