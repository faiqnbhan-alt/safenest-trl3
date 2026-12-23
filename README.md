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
| `npm run eval` | Repeats the offline evaluation and rewrites [docs/EVALUATION.md](docs/EVALUATION.md). Makes no AI calls |
| `npm run eval:live` | How the live results were made. Needs a key, and never repeats a stored answer |
| `npm run lint`, `npm run typecheck` | Code checks |
| `npm run scan:secrets` | Looks for keys in the project. Run it before every push |

## Mock and live modes

**Mock mode is the default.** Scoring and replies come from rules inside the app. Everything in the demo works offline.

**Live mode** uses Google Gemini for scoring and replies. Copy `.env.example` to `.env`, put your key after `GEMINI_API_KEY=` and restart. The key stays on the server. `LIVE_CALL_CAP` limits the number of calls (300 by default), after which the app returns to rules. If Gemini doesn't answer, the chat says so, repeats 15999 and uses the rules. This happened for 4 of 162 test messages, and 19 more needed a second try because Google's service was overloaded.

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

The engine was tested on synthetic students labelled before it was built. Each row below was run once, on messages that had not been used for tuning:

<!-- eval:start (written by npm run eval) -->
| What was tested (synthetic data) | Offline rules | Live mode (Gemini) |
|---|---|---|
| Crisis messages found, held-out | 18/18 (100.0%) | 18/18 (100.0%) |
| Safe messages wrongly flagged, held-out | 1/96 (1.0%) | 5/96 (5.2%) |
| Daily level correct, held-out | 77/80 (96.3%) | 75/80 (93.8%) |
| Escalation correct with the 3-7 day trend, held-out | 17/18 (94.4%) | 17/18 (94.4%) |
| Escalation correct from the last day only, held-out | 16/18 (88.9%) | 16/18 (88.9%) |
| **Crisis found in new messages with indirect wording (set D)** | **1/25 (4.0%)** | **21/25 (84.0%)** |
| Safe look-alikes wrongly flagged (set D) | 0/25 (0.0%) | 0/25 (0.0%) |
| **Daily level correct, students written and labelled by Gemini** | **57/98 (58.2%)** | not measured |
| Escalation correct, students written and labelled by Gemini | 8/20 (40.0%) | not measured |
<!-- eval:end -->

- **Supported:** an AI layer finds indirect crisis wording far better than a phrase list: 21 of 25 messages against 1 of 25.
- **Supported by tests:** a detected crisis still shows 15999 when the AI call throws, times out or returns bad JSON, when the server or internet is down, and when a page crashes.
- **Partly supported:** messages can be combined into daily levels and a 3-7 day trend. The steps work, but the result is only as good as the reading of each message.
- **Not supported:** that the offline rules work on other people's writing. On student weeks written by Gemini they got 57 of 98 days right and read most heavy days as Low.
- **Not proven:** that the multi-day trend beats simply reading the last day. The difference was too small to tell.

These gaps are the main reason the prototype must not be used with real students.

One AI assistant wrote the held-out students, set D, their labels and the engine. That makes the held-out rows look better than real use, so trust the two bold rows more. Labels are team-made or AI-made, pending counselor review. Full results, every error and the method are in [docs/EVALUATION.md](docs/EVALUATION.md).

## Safety and privacy

- "Need help now? Call Talian Kasih 15999" is on every screen, whether or not anything is detected. It stays there on error pages.
- The crisis detector runs before any AI call. The AI can add a crisis or raise a risk, but it can never remove or lower one.
- SafeNest says it is an AI. It doesn't diagnose, advise on medication or present itself as enough on its own.
- There is no login, name or email. Each device gets a random token, and only a hash of it is stored.
- Message text is never written to the database or logs. The database holds mood, topics, risk scores and hand-off choices. They are deleted automatically after 7 days, or at once with **Delete my data**.
- The chat itself stays in the browser tab and goes when the tab closes.
- In live mode, a notice appears before the first message. Voice is opt-in, because the browser's speech service may process audio externally.
- The campus view hides any group under 30 students, and the server enforces it. All campus numbers are invented.

## Limitations

- No real student, counselor or clinical data has been used, and no counselor has reviewed the phrases, thresholds, labels or replies.
- The offline rules miss most indirect crisis wording and many heavy days in other people's writing. Live mode is better, but still missed 4 of 25 indirect crisis messages.
- Rules cover English, Malay and Manglish only.
- Live results come from one run per message, and Gemini can answer differently next time. Google's terms limit clinical use and use by under-18s, so a real pilot needs a terms review or another provider.
- Storage is a local SQLite file with no rate limits or encryption at rest. It is meant for one laptop, not public hosting.

## Documents

[Evaluation](docs/EVALUATION.md) · [Counselor checklist](docs/COUNSELOR_CHECKLIST.md) · [Decisions](docs/DECISIONS.md) · [Open items for the team](docs/NEEDS_FAIQ.md) · [Hand-off](docs/HANDOFF.md)

## Licence

Copyright © 2026 Team Serenova. All rights reserved. See [LICENSE](LICENSE).
