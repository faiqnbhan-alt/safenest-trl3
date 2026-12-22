# Needs Faiq

- [ ] **Replace the Gemini key.** The first key was pasted into the PowerShell prompt, so it is in the terminal history. Delete it in Google AI Studio, create a new one and put it in `.env`. The exposed key was never used or stored by this project.
- [ ] **Try live mode.** `.env` had no key, so no real Gemini call was ever made. After adding a new key, run `npm run dev`, accept the notice and send a few made-up messages in each language. Until then, say "live mode is untested" if a judge asks.
- [ ] **Counselor review.** Give `docs/COUNSELOR_CHECKLIST.md` to a counselor. Phrases, thresholds, labels and replies are all team guesses.
- [ ] **Check the provider's terms before any real student uses it.** Google's terms restrict clinical use and apps for under-18s.
- [ ] **Is the repo meant to be public now?** You approved public. Other teams can read the idea, code and results. Change it under GitHub Settings if you want.
- [ ] **Visual reference.** The claude.ai link needed a sign-in, so the design follows your palette and fonts only. Compare it with your reference.
- [ ] **Permissions file.** `.claude/settings.json` was not created. The build did not need it, so there is nothing to do.
