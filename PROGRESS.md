# Progress

For a new session: read this, `docs/HANDOFF.md`, `docs/DECISIONS.md` and `docs/NEEDS_FAIQ.md`.

Rules that still apply: never read `.env`; never replace `eval/results/held-out-run.json` or tune on held-out errors; push only to `main` and tag `v0.3.0-trl3`; scan for secrets before every push.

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
- [ ] Live evaluation, each set once: `npm run eval:live -- held-out`, then `indirect`, then `replies`. A stopped run continues with the same command
- [ ] `npm run eval:independent` (Gemini writes and labels new student weeks), commit the file, then run the rules on it once
- [ ] Add both to `scripts/eval.ts`, the README and `docs/HANDOFF.md`, then push
- [ ] Counselor review
