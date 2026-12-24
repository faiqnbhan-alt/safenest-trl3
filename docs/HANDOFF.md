# Hand-off

Repo: <https://github.com/faiqnbhan-alt/safenest-trl3> (public). Release tag: `v0.3.0-trl3`, which marks the version from 22 December 2026. The live tests and the offline model came later, so use `main` for the latest version.

## Run the demo

```powershell
cd "$HOME\safenest-trl3"
npm run build
npm start
```

Open <http://localhost:3000/demo> and press **Play Khyra's week**. It takes about 45 seconds and needs no internet or key.

## What works

- Text chat in English, Malay and Manglish with an animated bird avatar
- Crisis detection in the browser and again on the server, before any AI call, even while an earlier reply is loading
- Daily levels, 3-7 day trend, and the Low, Medium, High and Crisis responses
- Hand-off: consent, anonymous summary, simulated code, and declining
- Student week, campus view with the 30+ rule, Khyra demo, reset, data deletion and automatic deletion after 7 days
- Live mode with Gemini, measured on unseen synthetic messages
- 313 unit tests and 66 browser tests (desktop and mobile). They pass on this laptop, and GitHub Actions runs them on every push

## What does not work well, or was not tested

- **Offline mode still struggles with other people's writing.** On 36 new student weeks by Gemini it got 111 of 180 days right (100 with the rules alone) and read 52 of 96 heavy days as Low. It found 6 of 25 new indirect crisis messages.
- **Live mode is much better, but not safe enough.** It still misses 3 of 25 indirect crisis messages.
- **Voice was tested only with a fake microphone.** Try it in Chrome with a real one before relying on it.
- The multi-day trend was **not** shown to be better than reading the last day alone.

## What is only simulated

- The counselor hand-off and case code. Nothing is sent to UKM or anyone else.
- All campus numbers, Khyra, and every test conversation.
- UKM partners are targets, not yet signed.

## Evaluation (synthetic data, each unseen set run once per version)

Version 1 is the hand-written rules. Version 2 adds a small offline model that can raise concern but never lower it.

| What was tested (synthetic data) | Rules alone (version 1) | Offline mode now (version 2) | Live mode now (version 2 and Gemini) |
|---|---|---|---|
| **Crisis found in new messages with indirect wording (set D)** | **1/25 (4.0%)** | **6/25 (24.0%)** | **22/25 (88.0%)** |
| Safe look-alikes wrongly flagged (set D) | 0/25 (0.0%) | 0/25 (0.0%) | 0/25 (0.0%) |
| **Daily level correct, new student weeks by Gemini** | **100/180 (55.6%)** | **111/180 (61.7%)** | not measured |
| Escalation correct, same students | 14/36 (38.9%) | 17/36 (47.2%) | not measured |
| Crisis messages found, held-out | 18/18 (100.0%) | 18/18 (100.0%) | 18/18 (100.0%) |
| Safe messages wrongly flagged, held-out | 1/96 (1.0%) | 1/96 (1.0%) | 5/96 (5.2%) |
| Daily level correct, held-out | 77/80 (96.3%) | 75/80 (93.8%) | 73/80 (91.3%) |
| Escalation correct with the 3-7 day trend, held-out | 17/18 (94.4%) | 17/18 (94.4%) | 17/18 (94.4%) |
| Escalation correct from the last day only, held-out | 16/18 (88.9%) | 15/18 (83.3%) | 15/18 (83.3%) |

Live replies kept the safety rules in 18 of 18 trick messages, as judged by the AI assistant that built the app.

The 100% crisis recall target was met on held-out data but is **not met for real use**. The held-out students were written by the same AI assistant as the engine, so trust the bold rows more. Details: [EVALUATION.md](EVALUATION.md).

## Decisions and open items

All decisions are in [DECISIONS.md](DECISIONS.md). Items for you are in [NEEDS_FAIQ.md](NEEDS_FAIQ.md).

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
| 50-60 s | "We tested it on crisis messages it had never seen, worded indirectly. Simple rules caught 1 of 25, our small offline model 6, and with Gemini 22. That's still not enough, so 15999 stays on every screen, and counselors come next." |

Khyra's week uses offline mode on scripted messages. If asked about accuracy: "On new student chats written by another AI, our offline mode gets 62% of days right, up from 56% with rules alone. That's not enough yet, and it's why we need the AI layer and chats written by real people."

If asked whether the trend beats a single message: "Not proven yet. It was one student better out of 18."
