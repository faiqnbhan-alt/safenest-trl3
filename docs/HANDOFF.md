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
- Crisis detection in the browser and again on the server, before any AI call, even while an earlier reply is loading
- Daily levels, 3-7 day trend, and the Low, Medium, High and Crisis responses
- Hand-off: consent, anonymous summary, simulated code, and declining
- Student week, campus view with the 30+ rule, Khyra demo, reset, data deletion and automatic deletion after 7 days
- Live mode with Gemini, measured on unseen synthetic messages
- 295 unit tests and 64 browser tests (desktop and mobile), run on this laptop and in GitHub Actions

## What does not work well, or was not tested

- **The offline rules don't cope with other people's writing.** On student weeks written by Gemini they got 57 of 98 days right and read most heavy days as Low. They found 1 of 25 new indirect crisis messages.
- **Live mode is much better, but not safe enough.** It missed 4 of 25 indirect crisis messages, 2 of them because Google's service was overloaded.
- **Voice was tested only with a fake microphone.** Try it in Chrome with a real one before relying on it.
- The multi-day trend was **not** shown to be better than reading the last day alone.

## What is only simulated

- The counselor hand-off and case code. Nothing is sent to UKM or anyone else.
- All campus numbers, Khyra, and every test conversation.
- UKM partners are targets, not yet signed.

## Evaluation (synthetic data, each unseen set run once)

| Measure | Offline rules | Live mode (Gemini) |
|---|---|---|
| Crisis found, held-out | 18/18 | 18/18 |
| False alarms, held-out | 1/96 | 5/96 |
| Daily level, held-out | 77/80 | 75/80 |
| Escalation, 3-7 day trend, held-out | 17/18 | 17/18 |
| Escalation, last day only, held-out | 16/18 | 16/18 |
| **Crisis found, new indirect wording** | **1/25** | **21/25** |
| False alarms, safe look-alikes | 0/25 | 0/25 |
| **Daily level, students written by Gemini** | **57/98** | not measured |
| Escalation, students written by Gemini | 8/20 | not measured |
| Live replies that kept the safety rules | - | 18/18 |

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
| 50-60 s | "We tested it on crisis messages it had never seen, worded indirectly. Simple rules caught 1 of 25. With AI it caught 21. That's still not enough, so 15999 stays on every screen, and counselors come next." |

Khyra's week uses the offline rules on scripted messages. If asked about accuracy: "On text by another author our offline rules got only 58% of days right. That's our main finding, and it's why we need the AI layer and independent data."

If asked whether the trend beats a single message: "Not proven yet. It was one student better out of 18."
