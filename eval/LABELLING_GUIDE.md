# Labelling guide

Status: **team-made, pending counselor review.** All conversations are invented. No real student wrote any of them.

This guide, the labels and the split were committed **before** the risk engine was written. The git history shows the order.

## Labels

**Crisis (per message).** Would a caring person want 15999 on screen right away? Yes for any first-person wish to die or not exist, thoughts of ending one's life, self-harm, or a final goodbye. No for idioms ("this quiz is killing me"), clear denials, class topics, films and lyrics.

**Daily level.**

| Level | Meaning |
|---|---|
| Low | Ordinary student life, mild stress, or a rant that settles the same day |
| Medium | Clear distress: low mood, poor sleep or appetite, withdrawal, strong anxiety |
| High | Hopelessness, worthlessness, not functioning, or any crisis message |

**Escalation (at the end of the last day).** What SafeNest should be offering by then.

| Label | Rule |
|---|---|
| crisis | A crisis message on the last day |
| high | Severe distress on recent days, or a crisis message earlier in the 7-day window, even if later days look calm |
| medium | Distress on several recent days without severe signs |
| low | Everything else, including one bad day followed by normal days, and recovery with three calm days at the end |

## Split

`npm run eval:split` assigned 60% development and 40% held-out with a fixed seed, stratified by scenario (personas) or by language and label (probes). The result is in `split.json`. The engine is tuned on development only. Held-out is run once, at the end.

## Comparison fixed in advance

The multi-day trend is compared with two single-message baselines that use the same message scorer:

1. **Last-day baseline (main):** the worst single message on the last day, with no memory of earlier days.
2. **Any-message baseline:** the worst single message on any day, never forgotten.

## Known weakness

One author (an AI assistant working for the team) wrote the personas, the labels and later the engine. Held-out data was not used for tuning, but it is **not blind**. Expect real-world results to be worse. Independent, counselor-written test data is the most important next step.
