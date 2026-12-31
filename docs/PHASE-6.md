# Phase 6 — Workspace design and hardening

## Design direction

HackaKnight is an interview preparation tool, not an AI chatbot landing page.
The visual system prioritizes task hierarchy, quiet neutral surfaces, one teal
accent, restrained borders and limited shadows. Standard workspace typography
uses a 12/14/20/32px scale; the marketing headline is the only larger exception.
Spacing is based on an 8px grid (4px for compact control details). Clear keyboard
focus, reduced-motion support, responsive navigation, dark mode and locally
scrollable tables are included. Previous theme choices are preserved.

The overview shows saved resume and interview activity rather than invented metrics.
The interview workspace separates the question, answer, voice input and history;
transcription, translation-after-recording, and typed answers retain their
existing behavior. The landing-page interview example is labeled as an example.

Design references:
- IBM Carbon typography: https://carbondesignsystem.com/guidelines/typography/overview/
- IBM Carbon data tables: https://carbondesignsystem.com/components/data-table/usage/
- Atlassian design tokens: https://atlassian.design/tokens/
- Atlassian elevation: https://atlassian.design/foundations/elevation/

## Reliability and security

- Route-level lazy loading of workspace pages.
- Compatible client lockfile remediation; no forced major-version upgrade.
- Bounded, process-local auth/upload rate and concurrency limits. These protect
  against repeated attempts and expensive operations, but are not a replacement
  for distributed or edge-level abuse protection across replicas.
- API body limit, no-store response headers, origin validation before parsing,
  generic authentication errors and reduced sensitive database/job logging.
- Static hosting security headers and CSP allowing the existing backend HTTP
  and WebSocket connections, with microphone permission retained.
- PostgreSQL certificate verification can be enabled with
  `DATABASE_SSL_VERIFY=true` and, if needed, `DATABASE_SSL_CA`.
  The existing TLS compatibility default is retained to avoid breaking the
  deployed database. Verify certificate trust in staging before enabling strict
  verification in production. Do not paste a connection string or certificate
  private key into source control.
- GitHub Actions validation for client and server (install, tests, frontend build,
  dependency audit). No production credentials are required.

## Verification

Local, fresh client install and production build: passed.
Client tests: 3 passed; backend tests: 22 passed.
At the time of the audit, npm reported 12 frontend vulnerabilities before the
compatible lockfile fix (2 critical, 8 high, 2 moderate), and zero afterwards.
Server audit reported zero. Audit results may change as advisories are published.
Initial production JS gzip size: 126.60 kB before, 104.61 kB after (~17% smaller).
This is a build-size measure, not measured end-user latency.

Chromium browser smoke test against the production static build with mocked API,
Socket.IO and speech events: landing, authentication screens, dashboard,
light/dark theme, interview and transcript preview, analytics, resume, question
bank, practice roles and mobile navigation/no viewport overflow passed. This
does not prove physical microphone support or production AI/database availability.

No database migrations, production credential changes, data resets or real
candidate account modifications are needed for this phase. Review the PR and
verify CI, Vercel preview, and a real signed-in voice/resume flow before merging
or promoting it to production.
