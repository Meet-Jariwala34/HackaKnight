# Phase 3 — secure mock interview

The old fixed-session-ID and static fallback score have been replaced. Five role-specific original questions are selected and snapshotted on the server. Socket.IO handshake and every request verify an access token and active account, and all session reads/writes are scoped to candidate ownership. Atomic compare-and-swap prevents duplicate answers or conflicting mutations; a repeated question ID returns the saved session. The existing tables are reused, with a versioned question snapshot in chat_transcript. Older history records remain untouched and are not displayed by the new version.

Default mode: **concept rubric** (keyword/phrase coverage, not semantic AI or a verified assessment of skill). Scores change with answer content. Reference answers are original authored educational examples. The optional AI-assisted mode is unavailable unless the operator explicitly configures `INTERVIEW_AI_ENABLED=true`, `GROQ_API_KEY`, and `INTERVIEW_GROQ_MODEL` (a supported Chat Completions JSON-mode model on their account). A candidate must select this mode, acknowledging their question and answer are sent to Groq. API keys remain server-side; no automatic transfer or provider fallback by default. Groq output is bounded and validated; errors show a clearly labeled local rubric fallback. No new infrastructure required. The existing Python voice agent remains unchanged; no live Python integration claimed.

Voice input uses browser SpeechRecognition with manual activation and editable text fallback. Permission denial, aborted recognition, missing microphone, unsupported browser and network errors reset recording; no auto-restart loop. Text-to-speech reads the question on demand. Browser speech processing may use an external browser service; do not include private information. Microphone behavior requires manual browser testing.

Production checklist:
- Merge, wait for Vercel/Render deployments. No migration or new credentials for rubric mode.
- Sign in with a dedicated account, start a role, submit text, test retry/reload/resume, verify five answers complete the session. Check history under another account is empty.
- Test microphone blocked/allowed in Chrome on HTTPS; type if speech is unavailable. Verify no recording indicator after stopping or losing permission.
- Optional Groq mode only after explicit environment setup and provider test. Do not paste secrets into Git or chat.
- Phase 4: global UI, mobile sidebar, GSAP, question bank, replace dashboard and jobs mock metrics.
- Remaining: multi-device session revocation and refresh-cookie behavior, robust distributed abuse limits, accessibility/browser QA, live AI provider validation. No existing records migrated or deleted.
