# Phase 5 — accessible voice input and interview performance analytics

## Voice modes

- **Live dictation:** Web Speech recognition with provisional words and confirmed words displayed separately. Confirmed text is appended to the editable answer once per result index. Unconfirmed text interrupted by a stop/error is offered as a draft, never presented as a confirmed result. A fresh recognition session is explicit; no indefinite automatic restart loop.
- **Cloud recording:** a feature-detected MediaRecorder flow with a 60-second recording and 3 MB upload cap. English, Hindi and Gujarati are selectable; native recognition language support varies. Groq Whisper v3 Turbo transcribes in the selected language, and Whisper large-v3 translates a recorded clip into English. The latter is performed **after recording**, not streaming or instant translation.
- **Typing:** always available. Neither microphone access nor cloud configuration is required to complete an interview.

Native recognition works only when the browser exposes the Web Speech API in a secure context. It may use a remote recognition engine (it is not guaranteed offline). The camera is not required. Microphone and recording can still fail due to browser/device/OS permissions, audio formats, or service connectivity. Feature detection is not a promise that every device or language works. Technical evaluation is designed for English responses; review translations and technical terms before submitting.

The native path does not send audio to the HackaKnight backend. Cloud recording is an explicit user action and sends a clip to Groq. No raw audio is persisted by HackaKnight. Abort signals cancel the browser request; provider processing may already have begun. The existing per-account rate limit, concurrency cap, authentication, file validation and timeout remain. The service's free/paid limits and availability apply.

Cloud mode uses the existing Render backend variables:
```env
INTERVIEW_TRANSCRIPTION_ENABLED=true
GROQ_API_KEY=<existing secret>
```
Never commit the key. No new secret or database migration is required. The feature is hidden when it isn't configured or the browser cannot record. Keep native mode as the default low-latency option; cloud latency includes recording, upload, server cold start and provider processing.

References: [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition), [MDN getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia), [Groq speech-to-text](https://console.groq.com/docs/speech-to-text).

## Performance analytics

Authenticated GET /api/interviews/analytics returns an aggregated account-specific snapshot from the latest 100 versioned sessions (up to 5 answers each). No new tables, writes, migration or raw transcripts exposed. It reports completed/ended/in-progress sessions, answer counts, question-level aggregated averages and topic coverage, up to ten completed-session averages per source (ordered by session start date), and up to eight concept mentions not detected. Rubric fallback scores are grouped with concept rubric scores and clearly counted; AI and rubric scores are never averaged together. These are practice measures, not hiring predictions. Concept gaps are lexical indicators, not evidence of actual knowledge deficiency. Rankings show sample sizes and exclude unscored/invalid answers from numeric averages.

Open **Interview progress** from the sidebar, dashboard or completed interview summary. Empty and unavailable states are explicit. The Vercel route supports direct navigation.

## Local verification

```bash
cd server && npm test
cd ../client && npm test && npm run build
```

18 backend tests including account-isolated analytics HTTP integration, score attribution, empty and bounded datasets, upload validation and mocked English translation provider route. 3 frontend helper tests cover interim/final transcript, deduplication, languages and feature detection. Production build passes. No actual browser microphone or live provider test was performed in development; Chromium executable unavailable. Manually verify desktop Chrome/Edge, mobile browser, unsupported-native case, denied permissions, speech pause/stop, optional translated clip, and analytics after completing an actual interview. No user data was modified.

Next phase: security/audit and performance review, CI/CD, README and architecture documentation.
