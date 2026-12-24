# Decisions

Choices made while building without supervision. Newest last.

| # | Decision | Why |
|---|---|---|
| 1 | Project lives in a short path (`~/safenest-trl3`) | The first folder's path was so long that TypeScript crashed on Windows |
| 2 | TypeScript 6.0 instead of 7 | `typescript-eslint` supports versions below 6.1 only |
| 3 | Node's built-in SQLite (`node:sqlite`) | No native compile step. Needs Node 22.18 or later |
| 4 | Gemini instead of Claude for live mode | Requested by the team lead. Default model `gemini-3.5-flash-lite` |
| 5 | Fonts are bundled from npm | The demo must work with no internet |
| 6 | Personas, labels and split were committed before the engine | So the evaluation order can be checked in git history |
| 7 | 60 single-message crisis probes added to the 45 personas | Personas alone contain too few crisis messages to test the detector properly |
| 8 | The held-out split was kept as the seed produced it, even though no English or Malay "rising to High" persona landed in it | Re-rolling the seed until it looks good would bias the result |
| 9 | Live mode uses `generateContent`, not Google's Interactions API | The Interactions API stores conversations by default |
| 10 | One AI call returns both the score and the reply | Half the calls, and the reply is written with the same reading of the message |
| 11 | The reply to a detected crisis never involves the AI | The safety reply must be instant and predictable. In live mode the message can still reach Gemini afterwards as chat history, if the student keeps talking |
| 12 | Message text is not stored on the server at all | It isn't needed for a trend. The chat lives in the browser tab only |
| 13 | Campus shares are rounded to 5% and no campus total is shown | A total would let someone work out the hidden small groups |
| 14 | `@axe-core/playwright` added as a test tool | Automatic accessibility checks on every main page |
| 15 | Bird avatar, layout and wording designed from the brief's palette and fonts | The visual reference link needed a sign-in and could not be opened |
| 16 | Extra crisis sentences (stress sets A, B, C) written during development, with first-run results kept | The first detector missed 44 of 78 new sentences. Reporting only the final scores would hide that |
| 17 | Sentences that named a method or place were removed from the stress sets | The project does not store methods |
| 18 | Engine frozen in commit `56fad48`, then held-out run once. Its one false alarm ("mati aku gelak...") was **not** fixed afterwards | Fixing it would turn held-out data into development data |
| 19 | CI also runs the browser tests and checks that the committed report matches the script | Stops the numbers in the README drifting from the code |
| 20 | After the held-out run, only the choice of prepared reply was changed (grief and family at Low) | Found while making the counselor checklist. It does not affect any score, and `npm run eval` confirms identical predictions |
| 21 | The server waits up to 2 seconds for a busy database, and the chat says when a message couldn't be counted | One browser test failed once in a full run. The cause was a real bug: a busy file silently lost the score. A test now reproduces it |
| 22 | `npm start` and `npm run dev` listen on this laptop only | The prototype has no rate limits, so it should not be open to the local network |
| 23 | First live check: 29 Gemini calls with made-up messages. 26 answered, 3 failed early on for an unrecorded reason and fell back to rules | The log now records a safe error code. In every try, Gemini flagged two indirect crisis messages that the rules miss. Two sentences are an example, not a measurement |
| 24 | Live timeout raised from 12 to 15 seconds. Thinking level kept at "low" | Replies took up to 10 seconds. "Minimal" was not clearly faster in 6 paired calls |
| 25 | Error pages show 15999, including the last-resort page | A crash used to take the 15999 bar away with the rest of the page |
| 26 | Messages can be sent while a reply is loading. They are answered in order | In live mode a crisis message could wait up to 15 seconds before the app even checked it |
| 27 | Scores and hand-off choices older than 7 days are deleted automatically | Nothing reads them, and keeping less is safer |
| 28 | A failed Gemini call is tried once more after a server error, a dropped connection or a cut-off answer | When Gemini fails, the rules take over, and they miss more indirect wording. Each try counts towards the call limit |
| 29 | Three lines added to the Gemini prompt before any live evaluation: Malay pronouns, no promises the app can't keep, no help with risky choices | Seen or suspected in the first live check |
| 30 | Set D (50 new messages) was written and committed after the rules were frozen, before anything was run on it | It is new to both the rules and the Gemini prompt |
| 31 | In live mode the higher risk of the two (rules or Gemini) is used | On development data Gemini scored "I feel so useless" and similar as Medium, where the label and the rules said High. The AI can add concern, never remove it |
| 32 | Gemini's prompt was not tuned further, although it marks some hopeless messages as a crisis | Showing 15999 to someone who feels hopeless is a small cost, and changing the prompt could lose real crises |
| 33 | The live evaluation asks about 9 times a minute, and waits after "too many calls" | A faster development run hit the key's speed limit, which one student chatting would not |
| 34 | Gemini also writes and labels a separate test set for the offline rules | The rules' author wrote all earlier test data, so a different author gives a fairer picture |
| 35 | When Gemini gives no answer, the chat says so and repeats 15999 | 2 of the 4 indirect crisis messages missed in live mode were missed during an outage. A missed check must not be silent |
| 36 | The offline rules were not changed after the test on Gemini's students, although it went badly | A fix needs new unseen data to prove it, and only 20 of the 300 approved calls were left |
| 37 | One student written by Gemini was removed and two invented lecturer names were shortened, before the rules were run | The message named a method. The names could match real staff |
| 38 | 6 of the 24 reply-safety messages were not sent | The run stopped at 280 calls, to leave 20 for demos |
| 39 | Offline mode version 2 adds a small logistic regression model beside the rules, instead of more hand-written rules | A phrase list only knows its author's wording. The model learns spellings and wording from thousands of examples, runs offline, and is simple enough for students to maintain |
| 40 | The rules stayed exactly as they were, and the model can only raise concern | Earlier results stay valid, and nothing the rules catch can be lost |
| 41 | The model learned from 3,895 messages by Gemini. 65 were dropped, including any heavy message that might name a method | Someone other than the rules' author should write the examples |
| 42 | After a first try found few indirect crisis messages, 24 more requests were built around commonly published warning signs | This was decided on development data, before version 2 was frozen |
| 43 | Version 2 was frozen in `fc63e5d`, then 36 new student weeks were written and both versions were run on them once | The gain is real but modest. It was not tuned further afterwards |
| 44 | Up to 100 more Gemini calls were approved by Faiq on 24 December 2026. `LIVE_CALL_CAP` in `.env` was raised from 300 to 400, and 369 are used | |
