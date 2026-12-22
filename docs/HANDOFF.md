# Hand-off

Repo: <https://github.com/faiqnbhan-alt/safenest-trl3> (public). Release tag: `v0.3.0-trl3`.

## Run the demo

```powershell
cd "$HOME\safenest-trl3"
npm run build
npm start
```

Open <http://localhost:3000/demo> and press **Play Khyra's week**. It takes about 45 seconds and needs no internet or key.

## What works

- Text chat in English, Malay and Manglish with an animated bird avatar
- Crisis detection in the browser and again on the server, before any AI call
- Daily levels, 3-7 day trend, and the Low, Medium, High and Crisis responses
- Hand-off: consent, anonymous summary, simulated code, and declining
- Student week, campus view with the 30+ rule, Khyra demo, reset and data deletion
- 273 unit tests and 50 browser tests (desktop and mobile), run on this laptop and in GitHub Actions
- A fresh clone, following the README, installs, builds, passes the unit tests and plays the demo

## What does not work, or was not tested

- **Indirect crisis wording is often missed.** On first contact with new indirect sentences, the detector found only 20 of 80.
- **Live mode has never called the real Gemini service**, because `.env` had no key. Only simulated AI failures and replies were tested.
- **Voice was tested only with a fake microphone.** Try it in Chrome with a real one before relying on it.
- The multi-day trend was **not** shown to be better than reading the last day alone.

## What is only simulated

- The counselor hand-off and case code. Nothing is sent to UKM or anyone else.
- All campus numbers, Khyra, and every test conversation.
- UKM partners are targets, not yet signed.

## Evaluation (synthetic data, mock mode)

| Measure | Development | Held-out (run once) |
|---|---|---|
| Crisis recall | 27/27 | 18/18 |
| False alarms | 0/154 | 1/96 |
| Daily level | 123/125 | 77/80 |
| Escalation, 3-7 day trend | 27/27 | 17/18 |
| Escalation, last day only | 25/27 | 16/18 |
| Escalation, worst message ever | 19/27 | 13/18 |

Crisis found in new indirect sentences: 14/40 (set B) and 6/40 (set C) on first run. The 100% recall target was met on held-out data but **should be treated as not met for real use**. The same AI assistant wrote the test data and the engine. Details: [EVALUATION.md](EVALUATION.md).

## Decisions and open items

All decisions are in [DECISIONS.md](DECISIONS.md). Items for you are in [NEEDS_FAIQ.md](NEEDS_FAIQ.md). The urgent one is to delete the exposed Gemini key.

## Needs a counselor's review

1. `src/config/crisis-phrases.ts`: phrases and ideas that trigger 15999
2. `src/config/thresholds.ts`: every level and trend number
3. `src/config/replies.ts`: replies and coping tips
4. `eval/LABELLING_GUIDE.md`: how the test data was labelled
5. [COUNSELOR_CHECKLIST.md](COUNSELOR_CHECKLIST.md): 20 sample replies to rate

## 60-second script for judges

Start on `/demo`. Press **Play Khyra's week** as you begin to speak.

| Time | Say |
|---|---|
| 0-10 s | "This is Khyra, 20, a UKM student. It's 2 AM in exam week. Counseling is closed, and she's afraid of being judged. Everything here is synthetic." |
| 10-25 s | "On day 1 she's fine: Low. By day 4 she isn't sleeping: Medium. No forms. SafeNest reads this from ordinary Manglish chat." |
| 25-40 s | "By day 7 it's High. SafeNest looks at the whole week, then offers a person." |
| 40-50 s | "She sees exactly what would be shared: levels and topics, never her words. She agrees. This hand-off is simulated." |
| 50-60 s | "On held-out synthetic data we found 18 of 18 crisis messages, but only 20 of 80 when the wording was indirect. That's why 15999 is on every screen, and why counselors come next." |

If asked whether the trend beats a single message: "Not proven yet. It was one persona better out of 18. We need independent data."
