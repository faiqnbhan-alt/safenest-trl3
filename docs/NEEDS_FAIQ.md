# Needs Faiq

- [ ] **Replace the Gemini key again.** A key was pasted into the chat on 24 December 2026. It was not used or saved from there, but it is in the chat history. Create a new key, save it with the clipboard command, then delete the pasted one.
- [ ] **More live calls.** 280 of the 300 approved calls are used. To test more, raise `LIVE_CALL_CAP` in `.env`.
- [ ] **Decide what to do about the offline rules.** They did badly on text by another author. The options are to improve them and test on new student weeks written by someone else, or to rely on live mode and keep the rules as a backup.
- [ ] **Test voice with a real microphone** in Chrome. Automated tests can only fake one.

- [x] **Replace the Gemini key.** Done by Faiq on 22 December 2026. The first key had been pasted into the PowerShell prompt. This project never used or stored it.
- [x] **Measure live mode.** Done on 24 December 2026. See `docs/EVALUATION.md`.
- [ ] **Counselor review.** Give `docs/COUNSELOR_CHECKLIST.md` to a counselor. Phrases, thresholds, labels and replies are all team guesses.
- [ ] **Check the provider's terms before any real student uses it.** Google's terms restrict clinical use and apps for under-18s.
- [ ] **Is the repo meant to be public now?** You approved public. Other teams can read the idea, code and results. Change it under GitHub Settings if you want.
- [ ] **Visual reference.** The claude.ai link is private (tried again on 24 December), so the design follows your palette and fonts only. Paste a screenshot if you want it compared.
- [ ] **Permissions file.** `.claude/settings.json` was not created. The build did not need it, so there is nothing to do.
