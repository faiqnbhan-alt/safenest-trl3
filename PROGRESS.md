# Progress

For a new session: read this, `docs/HANDOFF.md`, `docs/DECISIONS.md` and `docs/NEEDS_FAIQ.md`.

Rules that still apply: never read `.env`; never replace a stored run in `eval/results`, or claim an improvement on data that was used for tuning; push only to `main` and tag `v0.3.0-trl3`; scan for secrets before every push.

- [x] Phase 0: environment, answers, dry run, public repo
- [x] Labelled personas, probes and split (before the engine)
- [x] Risk engine
- [x] Chat, avatar, voice, hand-off, dashboards, Khyra demo
- [x] Unit and browser tests, screenshots checked on mobile and desktop
- [x] Engine frozen, held-out run once, `docs/EVALUATION.md`, counselor checklist
- [x] README, CI, safety review, fresh clone, `docs/HANDOFF.md`
- [x] First real Gemini calls (29 of 300 used)
- [x] Audit against the brief (24 December 2026): error pages, sending while a reply loads, automatic deletion after 7 days
- [x] Live mode checked on development data; prompt and rules frozen
- [x] Live evaluation, each set once (280 of 300 calls used). 6 reply-safety messages were not sent
- [x] Offline rules tested once on student weeks written and labelled by Gemini
- [x] Report, README and hand-off updated
- [x] Offline mode version 2: a small model beside the rules, frozen, then tested once on new student weeks (24 December 2026)
- [ ] Test chats written by people and labelled by counselors
- [ ] Counselor review
