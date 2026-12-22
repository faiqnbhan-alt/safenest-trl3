# SafeNest

> **Research and competition prototype. Not a medical device and not for real crisis support. If you need help now, call Talian Kasih 15999.**

*Your thoughts deserve a home, not a judge.*

SafeNest is an anonymous AI companion for Malaysian university students, built by team Serenova (FTSM, UKM). Students talk by text or voice in English, Malay or a mix. SafeNest reads mood and risk from the conversation over 3-7 days, with no forms, and offers a hand-off to a counselor when things stay hard. It is an early warning, never a diagnosis.

This is a TRL 3 prototype: an experiment on **synthetic conversations only**. The counselor hand-off is a **simulation**. UKM partners are targets, not yet signed.

| Chat | Crisis | Hand-off |
|---|---|---|
| ![Chat with a booking offer](docs/screenshots/chat-mobile.png) | ![Crisis card showing 15999](docs/screenshots/crisis-mobile.png) | ![Anonymous summary and consent](docs/screenshots/handoff-mobile.png) |

![Khyra's week on day 7](docs/screenshots/demo-desktop.png)

## Quick start

You need [Node.js](https://nodejs.org) 22.18 or later. No key, account or internet is needed after the install.

```bash
git clone https://github.com/faiqnbhan-alt/safenest-trl3.git
cd safenest-trl3
npm ci
npm run build
npm start
```

Open <http://localhost:3000/demo> and press **Play Khyra's week**. It takes about 45 seconds. For development, use `npm run dev` instead of the last two commands.

| Command | What it does |
|---|---|
| `npm test` | Unit tests |
| `npm run test:e2e` | Browser tests. Run `npx playwright install chromium` once and `npm run build` first |
| `npm run eval` | Repeats the evaluation and rewrites [docs/EVALUATION.md](docs/EVALUATION.md) |
| `npm run lint`, `npm run typecheck` | Code checks |
| `npm run scan:secrets` | Looks for keys in the project. Run it before every push |

## Mock and live modes

**Mock mode is the default.** Scoring and replies come from rules inside the app. Everything in the demo works offline.

**Live mode** uses Google Gemini for scoring and replies. Copy `.env.example` to `.env`, put your key after `GEMINI_API_KEY=` and restart. The key stays on the server. `LIVE_CALL_CAP` limits the number of calls (300 by default), after which the app returns to rules. **Live mode has had only a short check:** 29 calls with made-up messages, of which 26 were answered and 3 failed and fell back to rules. Replies took 1-10 seconds. Its accuracy has not been measured.

Use live mode with made-up messages only. On Gemini's free tier, Google may use the content to improve its products and people may review it. Before any real student pilot, the team must check the provider's terms or choose another provider. See [Limitations](#limitations).

## How it works

```mermaid
flowchart TD
    M[Student message] --> B{Crisis detector<br/>in the browser}
    B -- fires --> H[Show 15999 at once<br/>and offer the hand-off]
    B --> S{Crisis detector<br/>on the server}
    S -- fires --> R[Prepared safety reply<br/>no AI call]
    S -- quiet, live mode --> G[Gemini: score and reply as JSON]
    S -- quiet, mock mode --> L[Rules: score and reply]
    G -- timeout, error, bad JSON or unsafe reply --> L
    G --> D[Daily level<br/>Low, Medium or High]
    L --> D
    R --> D
    D --> T[3-7 day trend]
    T --> E{Escalation}
    E -- Low --> E1[Coping tip]
    E -- Medium --> E2[Check-ins and a booking offer]
    E -- High --> E3[Warm hand-off offer]
    E3 --> C[Consent, anonymous summary,<br/>simulated case code]
```

| Folder | Contents |
|---|---|
| `src/config` | Crisis phrases, thresholds and replies. **Counselors should review these** |
| `src/lib/risk` | Detector, scorer, daily levels and trend |
| `src/lib/chat` | Message pipeline, prepared replies and the check on AI replies |
| `src/lib/server` | SQLite storage, Gemini client and the 30+ rule |
| `src/app` | Pages and API routes |
| `eval` | Synthetic personas, labels, split and stored results |

## What TRL 3 proves

The rules engine was tested on synthetic personas labelled before it was built. The held-out part was run once, at the end. The last row uses separate, harder sentences:

<!-- eval:start (written by npm run eval) -->
| What was tested (synthetic data) | Result |
|---|---|
| Crisis messages found, held-out | 18/18 (100.0%) |
| Safe messages wrongly flagged, held-out | 1/96 (1.0%) |
| Daily level correct, held-out | 77/80 (96.3%) |
| Escalation correct with the 3-7 day trend, held-out | 17/18 (94.4%) |
| Escalation correct from the last day only, held-out | 16/18 (88.9%) |
| **Crisis found in new, indirect wording (first runs of stress sets B and C)** | **20/80 (25.0%)** |
<!-- eval:end -->

- **Supported:** risk can be read from English, Malay and mixed chat *when the wording is fairly direct*, and messages can be combined into daily levels and an escalation.
- **Supported by tests:** a detected crisis still shows 15999 when the AI call throws, times out or returns bad JSON, and when the server or internet is down.
- **Not proven:** that the multi-day trend beats simply reading the last day. The difference was too small to tell.
- **A serious gap:** the rules miss most crisis messages phrased in indirect ways they have not seen. This is the main reason the prototype must not be used with real students.

One AI assistant wrote the personas, the labels and the engine, so expect worse results in real use. Labels are team-made, pending counselor review. Full results, every error and the method are in [docs/EVALUATION.md](docs/EVALUATION.md).

## Safety and privacy

- "Need help now? Call Talian Kasih 15999" is on every screen, whether or not anything is detected.
- The crisis detector runs before any AI call. The AI can add a crisis, but it can never remove one.
- SafeNest says it is an AI. It doesn't diagnose, advise on medication or present itself as enough on its own.
- There is no login, name or email. Each device gets a random token, and only a hash of it is stored.
- Message text is never written to the database or logs. The database holds mood, topics, risk scores and hand-off choices. **Delete my data** removes them.
- The chat itself stays in the browser tab and goes when the tab closes.
- In live mode, a notice appears before the first message. Voice is opt-in, because the browser's speech service may process audio externally.
- The campus view hides any group under 30 students, and the server enforces it. All campus numbers are invented.

## Limitations

- No real student, counselor or clinical data has been used, and no counselor has reviewed the phrases, thresholds, labels or replies.
- Indirect crisis wording is often missed (see above).
- Rules cover English, Malay and Manglish only.
- Live mode has had only a 29-call check, so its accuracy is unknown. Google's terms limit clinical use and use by under-18s, so a real pilot needs a terms review or another provider.
- Storage is a local SQLite file with no rate limits or encryption at rest. It is meant for one laptop, not public hosting.

## Documents

[Evaluation](docs/EVALUATION.md) · [Counselor checklist](docs/COUNSELOR_CHECKLIST.md) · [Decisions](docs/DECISIONS.md) · [Open items for the team](docs/NEEDS_FAIQ.md) · [Hand-off](docs/HANDOFF.md)

## Licence

Copyright © 2026 Team Serenova. All rights reserved. See [LICENSE](LICENSE).
