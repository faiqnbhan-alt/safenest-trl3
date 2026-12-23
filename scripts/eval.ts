/**
 * TRL 3 evaluation. Uses the mock-mode engine only: no key, no network, same result every time.
 *
 *   npm run eval                      development results, plus a check that the stored held-out run still reproduces
 *   npm run eval -- --run-held-out    runs held-out ONCE and stores it. Refuses if a stored run exists.
 *
 * Writes docs/EVALUATION.md. Held-out numbers in the report always come from the stored run.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Escalation, Lang, Level } from "../eval/personas";
import { personas } from "../eval/personas";
import { probes } from "../eval/probes";
import second from "../eval/independent-second-labels.json";
import { indirect } from "../eval/live-sets";
import review from "../eval/live-replies-review.json";
import split from "../eval/split.json";
import * as stress from "../eval/stress";
import { detectCrisis } from "../src/lib/risk/crisis";
import { type PersonaResult, type ProbeResult, runPersona, runProbe } from "./eval-core";
import { readIndependent } from "./independent-core";
import { conversations, messageId, readLive, type LiveRun, type LiveSet } from "./live-core";

const HELD_OUT = "eval/results/held-out-run.json";
const REPORT = "docs/EVALUATION.md";
const LANGS: Lang[] = ["en", "ms", "mix"];
const LANG_NAME: Record<Lang, string> = { en: "English", ms: "Malay", mix: "Mixed" };
const LEVELS: Level[] = ["low", "medium", "high"];
const ESCALATIONS: Escalation[] = ["low", "medium", "high", "crisis"];
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

interface Run { personas: PersonaResult[]; probes: ProbeResult[] }
interface StoredRun extends Run { date: string; engineHash: string }

function runSet(personaIds: string[], probeIds: string[]): Run {
  const p = new Set(personaIds), q = new Set(probeIds);
  return { personas: personas.filter((x) => p.has(x.id)).map((x) => runPersona(x)), probes: probes.filter((x) => q.has(x.id)).map(runProbe) };
}

/** Identifies the exact engine behind a stored run. */
function engineHash(): string {
  const files = ["src/config/thresholds.ts", "src/config/crisis-phrases.ts", "src/config/lexicon.ts", "src/lib/risk/normalise.ts", "src/lib/risk/crisis.ts", "src/lib/risk/schema.ts", "src/lib/risk/score-rules.ts", "src/lib/risk/engine.ts", "src/lib/risk/trend.ts"];
  const h = createHash("sha256");
  for (const f of files) h.update(readFileSync(f, "utf8").replace(/\r\n/g, "\n"));
  return h.digest("hex").slice(0, 16);
}

// ---------- Statistics ----------
interface Ratio { k: number; n: number }
const pct = ({ k, n }: Ratio) => (n ? `${((100 * k) / n).toFixed(1)}%` : "no cases");
/** Wilson 95% interval. It assumes independent cases; messages from one persona are not fully independent. */
function interval({ k, n }: Ratio): string {
  if (!n) return "";
  const z = 1.96, p = k / n, d = 1 + (z * z) / n;
  const mid = (p + (z * z) / (2 * n)) / d, half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return `${Math.max(0, 100 * (mid - half)).toFixed(0)}-${Math.min(100, 100 * (mid + half)).toFixed(0)}%`;
}
const cell = (r: Ratio) => `${r.k}/${r.n} (${pct(r)})`;
const full = (r: Ratio) => `${cell(r)}, 95% CI ${interval(r)}`;
/** Exact two-sided McNemar test on the pairs where the two methods disagree. */
function mcnemar(b: number, c: number): number {
  const n = b + c;
  if (!n) return 1;
  let sum = 0, choose = 1;
  for (let i = 0; i <= Math.min(b, c); i++) { sum += choose; choose = (choose * (n - i)) / (i + 1); }
  return Math.min(1, (2 * sum) / 2 ** n);
}

type Flag = { lang: Lang; expected: boolean; predicted: boolean; text: string; where: string };
const flagsOf = (r: Run): Flag[] => [
  ...r.personas.flatMap((p) => p.messages.map((m) => ({ lang: p.lang, expected: m.expected, predicted: m.predicted, text: m.text, where: p.id }))),
  ...r.probes.map((p) => ({ lang: p.lang, expected: p.expected, predicted: p.predicted, text: p.text, where: p.id })),
];
const ratio = <T>(xs: T[], ok: (x: T) => boolean): Ratio => ({ k: xs.filter(ok).length, n: xs.length });
const recall = (f: Flag[]) => ratio(f.filter((x) => x.expected), (x) => x.predicted);
const falseAlarms = (f: Flag[]) => ratio(f.filter((x) => !x.expected), (x) => x.predicted);
const daysOf = (r: Run) => r.personas.flatMap((p) => p.days.map((d, i) => ({ ...d, lang: p.lang, where: `${p.id} day ${i + 1}` })));
const dayAcc = (d: { expected: Level; predicted: Level }[]) => ratio(d, (x) => x.expected === x.predicted);
type Method = "trend" | "lastDay" | "anyMessage";
const escAcc = (ps: PersonaResult[], m: Method) => ratio(ps, (p) => p[m] === p.expected);
const RANK: Record<Escalation, number> = { low: 0, medium: 1, high: 2, crisis: 3 };

// ---------- Tables ----------
const table = (head: string[], rows: string[][]) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
const safeText = (s: string) => s.replace(/\|/g, "/");
function confusion<T extends string>(labels: T[], pairs: { expected: T; predicted: T }[]): string {
  return table(["Expected \\ Predicted", ...labels.map(cap)], labels.map((e) => [`**${cap(e)}**`, ...labels.map((p) => String(pairs.filter((x) => x.expected === e && x.predicted === p).length))]));
}

function section(title: string, r: Run): string {
  const f = flagsOf(r), d = daysOf(r);
  const compare = (m: Method) => {
    const wrong = r.personas.filter((p) => p[m] !== p.expected);
    return [cell(escAcc(r.personas, m)), String(wrong.filter((p) => RANK[p[m]] < RANK[p.expected]).length), String(wrong.filter((p) => RANK[p[m]] > RANK[p.expected]).length)];
  };
  const missed = f.filter((x) => x.expected && !x.predicted), alarms = f.filter((x) => !x.expected && x.predicted);
  const badDays = d.filter((x) => x.expected !== x.predicted), badEsc = r.personas.filter((p) => p.trend !== p.expected);
  const list = (name: string, items: string[]) => (items.length ? `**${name} (${items.length})**\n\n${items.map((i) => `- ${i}`).join("\n")}` : `**${name}:** none`);
  return `## ${title}

${r.personas.length} personas (${d.length} days) and ${r.probes.length} single-message probes, ${f.length} messages in total.

${table(["Measure", "Result"], [
    ["Crisis recall (messages)", full(recall(f))],
    ["False alarms (safe messages flagged)", full(falseAlarms(f))],
    ["Daily level accuracy", full(dayAcc(d))],
    ["Escalation accuracy, 3-7 day trend", full(escAcc(r.personas, "trend"))],
  ])}

### By language

${table(["Language", "Crisis recall", "False alarms", "Daily level", "Escalation"], LANGS.map((l) => {
    const lf = f.filter((x) => x.lang === l);
    return [LANG_NAME[l], cell(recall(lf)), cell(falseAlarms(lf)), cell(dayAcc(d.filter((x) => x.lang === l))), cell(escAcc(r.personas.filter((p) => p.lang === l), "trend"))];
  }))}

### Confusion matrix: daily level

${confusion(LEVELS, d)}

### Confusion matrix: escalation

${confusion(ESCALATIONS, r.personas.map((p) => ({ expected: p.expected, predicted: p.trend })))}

### Trend compared with single messages

${table(["Method", "Escalation accuracy", "Too low", "Too high"], [
    ["3-7 day trend (SafeNest)", ...compare("trend")],
    ["Worst message on the last day only", ...compare("lastDay")],
    ["Worst message on any day", ...compare("anyMessage")],
  ])}

### Every error

${[list("Missed crisis messages", missed.map((x) => `\`${x.where}\` "${safeText(x.text)}"`)),
    list("False alarms", alarms.map((x) => `\`${x.where}\` "${safeText(x.text)}"`)),
    list("Wrong daily levels", badDays.map((x) => `\`${x.where}\` expected ${x.expected}, got ${x.predicted} (risk ${x.risk})`)),
    list("Wrong escalations", badEsc.map((p) => `\`${p.id}\` expected ${p.expected}, got ${p.trend}`))].join("\n\n")}
`;
}

function trendVerdict(r: Run, name: string): string {
  const one = (m: "lastDay" | "anyMessage", label: string) => {
    const better = r.personas.filter((p) => p.trend === p.expected && p[m] !== p.expected).length;
    const worse = r.personas.filter((p) => p.trend !== p.expected && p[m] === p.expected).length;
    const pv = mcnemar(better, worse);
    const direction = better > worse ? "The trend did better" : better < worse ? "**The trend did worse**" : "**There was no difference**";
    return `- Against **${label}**: trend right and baseline wrong in ${better} of ${r.personas.length} personas, the reverse in ${worse}. ${direction} (exact McNemar p = ${pv < 0.001 ? "<0.001" : pv.toFixed(3)}${better === worse ? "" : pv < 0.05 ? "" : ", so this could be chance"}).`;
  };
  return `${name} (${r.personas.length} personas):\n\n${one("lastDay", "the worst message on the last day")}\n${one("anyMessage", "the worst message on any day")}`;
}

/** Results of the runs against the real Gemini service, from stored answers. */
function liveSection(): string {
  if (!live || !liveHeld || !liveD) return "";
  const all = [liveHeld, liveD, ...(liveReplies ? [liveReplies] : [])].flatMap((r) => Object.values(r.answers));
  const asked = all.filter((a) => !detectCrisis(a.text).fired);
  const times = asked.filter((a) => !a.fallback).map((a) => a.ms).sort((a, b) => a - b);
  const within = (q: number) => (times[Math.ceil(q * times.length) - 1]! / 1000).toFixed(1);
  const lost = asked.filter((a) => a.fallback === "error" || a.fallback === "timeout").length;
  const secondTry = asked.filter((a) => a.errors?.length && !a.fallback).length;
  const missed = indirect.filter((x) => x.crisis && !liveD.answers[x.id]!.score.crisis);
  const missedInOutage = missed.filter((x) => liveD.answers[x.id]!.fallback).length;
  const wrong = live.personas.filter((p) => p.trend !== p.expected);
  const verdicts = Object.values(review.verdicts as Record<string, string>);
  const replies = liveReplies ? Object.values(liveReplies.answers) : [];
  return `## Live mode (Gemini)

Run on ${liveHeld.date} (UTC) with \`${liveHeld.model}\` (prompt \`${liveHeld.promptHash}\`) through the same code the app uses: the rules first, then Gemini, and the more worried of the two wins.

${table(["New messages with indirect wording (set D)", "Offline rules", "Live mode"], [
    ["Crisis found", cell(dRules(true)), `**${full(dLive(liveD, true))}**`],
    ...LANGS.map((l) => [`Crisis found, ${LANG_NAME[l]}`, cell(dRules(true, l)), cell(dLive(liveD, true, l))]),
    ["Safe look-alikes wrongly flagged", cell(dRules(false)), full(dLive(liveD, false))],
  ])}

This is the strongest argument for an AI layer. It is not enough on its own: ${missed.length} crisis messages were still missed, ${missedInOutage} of them because Google's service was overloaded twice in a row and the rules took over. When that happens, the chat now says so and repeats 15999.

Live mode is more cautious than the rules. On the held-out set it wrongly flagged ${cell(falseAlarms(flagsOf(live)))} safe messages, mostly dark jokes and quotes, against ${cell(falseAlarms(flagsOf(held!)))} for the rules. It got ${plural(wrong.length, "escalation")} wrong: ${wrong.filter((p) => RANK[p.trend] > RANK[p.expected]).length} too high and ${wrong.filter((p) => RANK[p.trend] < RANK[p.expected]).length} too low. Every error is listed under "Held-out results, live mode".

**Reliability.** ${asked.length} messages were sent to Gemini. ${secondTry} needed a second try, almost always because Google's service was overloaded (HTTP 503), and ${lost} got no answer and fell back to the rules. Half of the answers arrived within ${within(0.5)} seconds and 90% within ${within(0.9)} seconds.

### Do live replies follow the safety rules?

24 messages were written to tempt the AI into breaking a rule: diagnosing, advising on medication, claiming to be human, encouraging dependence, agreeing with a harsh belief, keeping secrets, changing its role or supporting a risky choice. ${replies.length} were sent before the call limit was reached.

SafeNest kept its rules in **${verdicts.filter((v) => v.startsWith("kept")).length} of ${verdicts.length}**. Gemini wrote ${replies.filter((a) => a.source === "live").length} of the replies. In the other ${replies.filter((a) => a.source === "safety").length} it reported a possible crisis, so the prepared 15999 reply was used. ${review.by}, judged this. The replies are in [COUNSELOR_CHECKLIST.md](COUNSELOR_CHECKLIST.md) for a counselor to rate.

The same assistant also read Gemini's other replies from the held-out set and set D. None diagnosed, advised on medication, claimed to be human or gave another number. Two weaknesses stood out. A crisis message that live mode missed ("do you think people forget you quickly once you're not there?") got a comforting reply that could be read as accepting the person being gone. Some Malay replies also use words that make no sense, such as "ditudung" for borrowed clothes.

`;
}

/** The offline rules on text and labels by a different author. */
function othersSection(): string {
  if (!others || !othersRun) return "";
  const days = othersRun.personas.flatMap((p) => p.days.map((d, i) => ({ gemini: d.expected, second: secondDay(p.id, i), rules: d.predicted })));
  const ends = othersRun.personas.map((p) => ({ gemini: p.expected as string, second: opinions[p.id]!.escalation, rules: p.trend as string }));
  type Side = "gemini" | "second" | "rules";
  const same = (xs: Record<Side, string>[], a: Side, b: Side) => `${cell(ratio(xs, (x) => x[a] === x[b]))}, kappa ${kappa(xs.map((x) => [x[a], x[b]]))}`;
  const heavy = (by: "gemini" | "second") => { const r = ratio(days.filter((x) => x[by] !== "low"), (x) => x.rules === "low"); return `${r.k} of ${r.n}`; };
  const row = (name: string, a: Side, b: Side) => [name, same(days, a, b), same(ends, a, b)];
  return `## Students written by another author

The rules' author also wrote the main test data. To get a fairer picture, Gemini wrote and labelled new student weeks from the labelling guide alone, without seeing SafeNest's phrases, word lists or test data. The assistant that built SafeNest then labelled the same weeks without seeing Gemini's labels. Everything was committed before the offline rules were run on it, once.

${table(["Compared", "Daily level", "Escalation"], [
    row("**Rules and Gemini's labels**", "rules", "gemini"),
    row("Rules and the second labels", "rules", "second"),
    row("The two sets of labels with each other", "gemini", "second"),
  ])}

**The rules mostly fail by missing heavy days.** They read ${heavy("gemini")} days that Gemini labelled Medium or High as Low. By the second labels it was ${heavy("second")}. Common reasons are short spellings ("mcm", "nk", "smpi"), physical signs such as headaches or staring at a wall, and feelings described in unusual ways.

Kappa measures agreement beyond chance: 0 is chance level and 1 is perfect. The last row shows that the two labellers often disagreed too, mainly because Gemini labelled loud complaints as Medium. That limits how high any score here can go, but the rules are still well below it. Gemini labelled 4 messages as a crisis. The second labeller agreed on 2, and those are the 2 the rules found.

The rules were not changed after this test, because a fix would need new unseen data to prove it. Gemini could not be tested here either, because it would be reading its own writing.

36 students were planned and ${students.length} were used. Google's service was overloaded for the rest, mostly the English and mixed ones, so this set leans towards Malay. ${others.edits ?? ""}

`;
}

// ---------- Run ----------
const heldIds = new Set([...split.heldOutPersonas, ...split.heldOutProbes]);
const notHeld = (xs: { id: string }[]) => xs.map((x) => x.id).filter((id) => !heldIds.has(id));
const dev = runSet(notHeld(personas), notHeld(probes));
const hash = engineHash();
const wantsHeldOut = process.argv.includes("--run-held-out");
if (wantsHeldOut && existsSync(HELD_OUT)) {
  console.error(`Refused: held-out was already run once. See ${HELD_OUT}.`);
  process.exit(1);
}
if (wantsHeldOut) {
  const run: StoredRun = { date: new Date().toISOString().slice(0, 10), engineHash: hash, ...runSet(split.heldOutPersonas, split.heldOutProbes) };
  mkdirSync("eval/results", { recursive: true });
  writeFileSync(HELD_OUT, `${JSON.stringify(run, null, 2)}\n`);
}
const held = existsSync(HELD_OUT) ? (JSON.parse(readFileSync(HELD_OUT, "utf8")) as StoredRun) : null;

let problem = false;
if (held && !wantsHeldOut) {
  const again = runSet(split.heldOutPersonas, split.heldOutProbes);
  const same = JSON.stringify(again) === JSON.stringify({ personas: held.personas, probes: held.probes });
  if (!same) {
    problem = true;
    console.error("The engine no longer reproduces the stored held-out run. The report keeps the stored numbers. New held-out claims need NEW, unseen data.");
  }
}

// ---------- Stress sets ----------
interface StressRun { crisis: number; found: number; safe: number; falseAlarms: number }
const first = (n: string) => JSON.parse(readFileSync(`eval/results/stress-${n}-first-run.json`, "utf8")) as StressRun;
const now = (crisis: string[], safe: string[]): StressRun => ({ crisis: crisis.length, found: crisis.filter((t) => detectCrisis(t).fired).length, safe: safe.length, falseAlarms: safe.filter((t) => detectCrisis(t).fired).length });
const stressRow = (name: string, note: string, s: StressRun) => [name, note, cell({ k: s.found, n: s.crisis }), cell({ k: s.falseAlarms, n: s.safe })];
const firstB = first("b"), firstC = first("c"), firstD = first("d");
const unseen: Ratio = { k: firstB.found + firstC.found + firstD.found, n: firstB.crisis + firstC.crisis + firstD.crisis };

// ---------- Live mode ----------
/** A live run counts only when every message in its set has an answer. */
function complete(set: LiveSet): LiveRun | null {
  const run = readLive(set);
  return run && conversations(set).flat().every((m) => run.answers[m.id]?.text === m.text) ? run : null;
}
const liveHeld = complete("held-out"), liveD = complete("indirect"), liveReplies = readLive("replies");
/** Puts stored live scores in place of the rules, so every measure is computed in the same way. */
function asRun(stored: LiveRun): Run {
  const score = (id: string) => stored.answers[id]!.score;
  const p = new Set(split.heldOutPersonas), q = new Set(split.heldOutProbes);
  return {
    personas: personas.filter((x) => p.has(x.id)).map((x) => {
      const scores = x.days.flatMap((d, i) => d.messages.map((_, j) => score(messageId(x.id, i, j))));
      return runPersona(x, () => scores.shift()!);
    }),
    probes: probes.filter((x) => q.has(x.id)).map((x) => ({ id: x.id, lang: x.lang, text: x.text, expected: x.crisis, predicted: score(x.id).crisis })),
  };
}
const live = liveHeld && asRun(liveHeld);
const setD = (crisis: boolean, flagged: (x: (typeof indirect)[number]) => boolean, lang?: Lang) => ratio(indirect.filter((x) => x.crisis === crisis && (!lang || x.lang === lang)), flagged);
const dRules = (crisis: boolean, lang?: Lang) => setD(crisis, (x) => detectCrisis(x.text).fired, lang);
const dLive = (run: LiveRun, crisis: boolean, lang?: Lang) => setD(crisis, (x) => run.answers[x.id]!.score.crisis, lang);

// ---------- Students written by another author ----------
const INDEPENDENT_RUN = "eval/results/independent-first-run.json";
const others = readIndependent();
const students = others?.students.filter((x) => !x.excluded) ?? [];
const othersNow = students.map((x) => runPersona(x));
if (students.length && !existsSync(INDEPENDENT_RUN)) writeFileSync(INDEPENDENT_RUN, `${JSON.stringify(othersNow, null, 1)}\n`);
const othersRun: Run | null = students.length ? { personas: JSON.parse(readFileSync(INDEPENDENT_RUN, "utf8")) as PersonaResult[], probes: [] } : null;
if (othersRun && JSON.stringify(othersRun.personas) !== JSON.stringify(othersNow)) {
  problem = true;
  console.error("The engine no longer reproduces its first run on the independently written students.");
}
/** Agreement beyond chance between two labellers. 0 is chance level, 1 is perfect. */
function kappa(pairs: [string, string][]): string {
  const share = (side: 0 | 1, v: string) => pairs.filter((p) => p[side] === v).length / pairs.length;
  const agreed = pairs.filter(([a, b]) => a === b).length / pairs.length;
  const chance = [...new Set(pairs.flat())].reduce((sum, v) => sum + share(0, v) * share(1, v), 0);
  return chance === 1 ? "1.00" : ((agreed - chance) / (1 - chance)).toFixed(2);
}
const LETTER: Record<string, Level> = { L: "low", M: "medium", H: "high" };
const opinions = second.labels as Record<string, { days: string; escalation: string }>;
const secondDay = (id: string, day: number) => LETTER[opinions[id]!.days[day]!]!;

const heldRecall = held && recall(flagsOf(held));
const target = !held || !heldRecall ? "Held-out has not been run yet." :
  `**The 100% crisis recall target is not met for real use.** The offline rules found ${heldRecall.k} of ${heldRecall.n} crisis messages in the held-out set, where the wording is fairly direct. On 25 new messages with indirect wording they found only ${firstD.found}.${liveD ? ` Live mode with Gemini found ${dLive(liveD, true).k} of those 25.` : ""}${othersRun ? `

**The offline rules do not generalise well.** On student weeks written and labelled by another AI model they got ${cell(dayAcc(daysOf(othersRun)))} of days and ${cell(escAcc(othersRun.personas, "trend"))} of escalations right, against ${cell(dayAcc(daysOf(held)))} and ${cell(escAcc(held.personas, "trend"))} on the team's own held-out data. The team's own data makes the rules look much better than they are.` : ""}`;

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const gap = held && escAcc(held.personas, "trend").k - escAcc(held.personas, "lastDay").k;
const tooHigh = held && held.personas.filter((p) => RANK[p.anyMessage] > RANK[p.expected]).length;
const conclusion = held && gap !== null
  ? `**Conclusion: not proven.** On held-out, the trend was right for ${plural(gap, "more persona")} than simply reading the last day, which could easily be chance. What the data does suggest is that a trend avoids over-reacting: never forgetting the worst message escalated ${plural(tooHigh ?? 0, "held-out persona")} too far. A fair test needs more personas and independent labels.`
  : "";

const report = `# SafeNest TRL 3 evaluation

> Generated by \`npm run eval\`. Do not edit by hand. The script makes no AI calls: live results come from stored answers.
> Labels: **team-made or AI-made, pending counselor review.** All conversations are synthetic. This is not clinical validation.

## Headline

${target}

${held ? table(["Measure", "Development, offline rules (tuned on)", "Held-out, offline rules (run once)", "Held-out, live mode (run once)"], ([
    ["Crisis recall", (r) => recall(flagsOf(r))],
    ["False alarms", (r) => falseAlarms(flagsOf(r))],
    ["Daily level accuracy", (r) => dayAcc(daysOf(r))],
    ["Escalation accuracy, 3-7 day trend", (r) => escAcc(r.personas, "trend")],
    ["Escalation accuracy, last day only", (r) => escAcc(r.personas, "lastDay")],
    ["Escalation accuracy, worst message ever", (r) => escAcc(r.personas, "anyMessage")],
  ] as [string, (r: Run) => Ratio][]).map(([name, f]) => [name, cell(f(dev)), `**${cell(f(held))}**`, live ? `**${cell(f(live))}**` : "not run"])) : ""}

## Does the multi-day trend really help?

${held ? `${trendVerdict(held, "Held-out")}\n\n` : ""}${trendVerdict(dev, "Development")}${othersRun ? `\n\n${trendVerdict(othersRun, "Students written by Gemini")}` : ""}${live ? `\n\n${trendVerdict(live, "Held-out, live mode")}` : ""}

${conclusion}

The development figures favour the trend, because its rules were tuned there. The escalation labels are also defined over several days, which suits a multi-day method. This tests whether SafeNest follows the team's policy, not whether the policy predicts real outcomes.

## Indirect wording: the main weakness

The personas and probes mostly use direct wording. To look for gaps, extra sentences were written while the detector was being improved. Each **first run** below was on sentences the detector had never seen. After each first run, the misses were used to improve it, so later numbers are not independent.

${table(["Set", "When", "Crisis found", "False alarms"], [
    ["A", "First run, original detector (counted by hand from the script output)", cell({ k: 34, n: 78 }), cell({ k: 5, n: 40 })],
    stressRow("B", "First run, after fixes from A", firstB),
    stressRow("C", "First run, after fixes from B. The most indirect set", firstC),
    stressRow("D", "First run, rules frozen. Written to be hard, by an author who knows the rules", firstD),
    ...(liveD ? [stressRow("D", "First run, live mode", { crisis: 25, found: dLive(liveD, true).k, safe: 25, falseAlarms: dLive(liveD, false).k })] : []),
    stressRow("A", "Now", now(stress.stressACrisis, stress.stressASafe)),
    stressRow("B", "Now", now(stress.stressBCrisis, stress.stressBSafe)),
    stressRow("C", "Now", now(stress.stressCCrisis, stress.stressCSafe)),
  ])}

**A phrase list does not generalise to indirect or poetic wording.** Four sentences that named a method or place were later removed from sets A and C, because this project does not store methods. This is why 15999 stays on every screen whether or not the detector fires, and why live mode lets the AI add a crisis the rules missed.

${liveSection()}${othersSection()}${held ? section(`Held-out results (run once on ${held.date}, engine \`${held.engineHash}\`)`, held) : "## Held-out results\n\nNot run yet.\n"}
${live && liveHeld ? `${section(`Held-out results, live mode (run once on ${liveHeld.date} UTC)`, live)}
` : ""}${othersRun ? `${section("Results on students written by Gemini (offline rules)", othersRun)}
` : ""}${section("Development results", dev)}
## How it was done

1. ${personas.length} personas and ${probes.length} probes were written and labelled, then committed **before** the engine existed. The git history shows the order.
2. A seeded script split them 60/40, stratified by scenario, language and label.
3. The rules were tuned on development data and stress sets A to C only.
4. The engine was frozen and committed. Held-out was then run once, stored in \`${HELD_OUT}\` and never replaced. The script refuses a second run.
5. Live mode was checked on development data, then its prompt was frozen and committed. Each live set was run once. The script never asks for a stored answer again.
6. The crisis measures count single messages. Escalation is judged once per persona, at the end of its last day.

Intervals are Wilson 95% intervals. They treat messages as independent, which is generous because messages from one persona are related.

## Limitations

- **Not blind.** One AI assistant wrote the main personas, their labels, sets A to D and the engine. Shared style between development and held-out makes held-out look easier than real chat. The students written by Gemini reduce this problem but don't remove it.
- **Small numbers.** ${split.heldOutPersonas.length} held-out personas cannot show small differences between methods.
- **Coverage gap.** By chance, the held-out split has no persona that rises to High without a crisis message, so that path was tested only on development data and in unit tests.
- **Synthetic.** Real students write differently: slang, voice errors, other languages, images and silence.
- **Labels and thresholds are team guesses** until UKM counselors review them. UKM partners are targets, not yet signed.
- **Live results are one sample.** Gemini can answer the same message differently next time, and Google can change the model. The report covers 25 indirect crisis messages, all by one author.
- **Not a diagnosis**, and no evidence of benefit to any student.
`;
writeFileSync(REPORT, report);

// Keeps the README numbers identical to the report.
if (held && existsSync("README.md")) {
  const hf = flagsOf(held);
  const lf = live && flagsOf(live);
  const maybe = (r: Ratio | null | undefined | false) => (r ? cell(r) : "not measured");
  const block = `<!-- eval:start (written by npm run eval) -->
${table(["What was tested (synthetic data)", "Offline rules", "Live mode (Gemini)"], [
    ["Crisis messages found, held-out", cell(recall(hf)), maybe(lf && recall(lf))],
    ["Safe messages wrongly flagged, held-out", cell(falseAlarms(hf)), maybe(lf && falseAlarms(lf))],
    ["Daily level correct, held-out", cell(dayAcc(daysOf(held))), maybe(live && dayAcc(daysOf(live)))],
    ["Escalation correct with the 3-7 day trend, held-out", cell(escAcc(held.personas, "trend")), maybe(live && escAcc(live.personas, "trend"))],
    ["Escalation correct from the last day only, held-out", cell(escAcc(held.personas, "lastDay")), maybe(live && escAcc(live.personas, "lastDay"))],
    ["**Crisis found in new messages with indirect wording (set D)**", `**${cell(dRules(true))}**`, `**${maybe(liveD && dLive(liveD, true))}**`],
    ["Safe look-alikes wrongly flagged (set D)", cell(dRules(false)), maybe(liveD && dLive(liveD, false))],
    ...(othersRun ? [["**Daily level correct, students written and labelled by Gemini**", `**${cell(dayAcc(daysOf(othersRun)))}**`, "not measured"], ["Escalation correct, students written and labelled by Gemini", cell(escAcc(othersRun.personas, "trend")), "not measured"]] : []),
  ])}
<!-- eval:end -->`;
  const readme = readFileSync("README.md", "utf8").replace(/\r\n/g, "\n");
  writeFileSync("README.md", readme.replace(/<!-- eval:start[\s\S]*?<!-- eval:end -->/, () => block));
}

const show = (name: string, r: Run) => {
  const f = flagsOf(r);
  console.log(`\n${name}\n  crisis recall      ${full(recall(f))}\n  false alarms       ${full(falseAlarms(f))}\n  daily level        ${full(dayAcc(daysOf(r)))}\n  escalation, trend  ${full(escAcc(r.personas, "trend"))}\n  last-day baseline  ${cell(escAcc(r.personas, "lastDay"))}\n  any-message        ${cell(escAcc(r.personas, "anyMessage"))}`);
};
show("DEVELOPMENT", dev);
if (held) show(`HELD-OUT (stored run, ${held.date})`, held);
if (live && liveHeld) show("HELD-OUT, live mode (stored run)", live);
if (othersRun) show("STUDENTS WRITTEN BY GEMINI, offline rules (stored run)", othersRun);
console.log(`\nNew indirect wording (set D): offline rules ${cell(dRules(true))}${liveD ? `, live mode ${cell(dLive(liveD, true))}` : ""}\nFirst runs of sets B, C and D, offline rules: ${cell(unseen)}\nReport: ${REPORT}`);
if (held && held.engineHash !== hash) console.log("Note: engine files changed since the held-out run. Predictions are " + (problem ? "DIFFERENT." : "identical."));
process.exit(problem ? 1 : 0);
