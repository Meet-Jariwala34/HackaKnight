# Phase 2: ATS analysis

The original upload called a nonexistent /extract-resume route (Python exposes /analyze). This phase runs PDF extraction in a bounded Node worker and computes transparent role-specific required skill coverage locally. No external credentials or Python deployment are needed; the team's original Python code is retained. This is an explainable heuristic, not a commercial ATS or generative AI model.

PDF limits: 5 MB, 15 pages, 60,000 characters, 12 second extraction time, two simultaneous extraction workers per instance. Scanned/image-only and encrypted PDFs are rejected. The server saves the existing analysis fields using a transaction; raw PDF and text are not saved. History is scoped to the authenticated account's email. No database schema change is required.

Node 22.13+ or Node 24 required for the PDF dependency. Run `npm ci` and `npm test` in server. Run the client build before deploying.

## Recorded from production feedback
- /api/upload returned 500: investigated in this phase (old Python route mismatch).
- /api/auth/refresh returned 401: expected on a signed-out session, investigate if repeated on reload after login; confirm cookie and refresh behavior.
- Browser speech recognition reported not-allowed/aborted while recording appeared active: Phase 3 must handle permission errors, reset recording state, stop retry loops, provide text fallback.
- WebSocket connection succeeded; interview still needs authenticated session ownership, real evaluation, no fixed session ID, and truthful UI.
- Dashboard/job cards currently contain sample metrics; replace with actual stored data or explicit practice labeling. Question bank route is still missing. Responsive layout and visual redesign follow.
- The current role list uses four fictional practice roles. This is not a recruitment decision tool.

## Smoke test after deployment
Sign in, select a role, upload a text-based synthetic PDF, check real score/missing skills, reload the results page and verify history. Check a separate account cannot see the first user's history. Do not use real private CVs for automated tests.
