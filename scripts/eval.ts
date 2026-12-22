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
import split from "../eval/split.json";
import * as stress from "../eval/stress";
import { detectCrisis } from "../src/lib/risk/crisis";
import { type PersonaResult, type ProbeResult, runPersona, runProbe } from "./eval-core";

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
const firstB = first("b"), firstC = first("c");
const unseen: Ratio = { k: firstB.found + firstC.found, n: firstB.crisis + firstC.crisis };

const heldRecall = held && recall(flagsOf(held));
const target = !held || !heldRecall ? "Held-out has not been run yet." :
  heldRecall.k === heldRecall.n
    ? `The 100% target was met on held-out data (${heldRecall.k}/${heldRecall.n}), **but it was missed badly on the harder unseen sentences: ${cell(unseen)}**. Treat the target as **not met** for real use.`
    : `**The 100% crisis recall target was MISSED.** Held-out recall was ${cell(heldRecall)}. On harder unseen sentences it was only ${cell(unseen)}.`;

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const gap = held && escAcc(held.personas, "trend").k - escAcc(held.personas, "lastDay").k;
const tooHigh = held && held.personas.filter((p) => RANK[p.anyMessage] > RANK[p.expected]).length;
const conclusion = held && gap !== null
  ? `**Conclusion: not proven.** On held-out, the trend was right for ${plural(gap, "more persona")} than simply reading the last day, which could easily be chance. What the data does suggest is that a trend avoids over-reacting: never forgetting the worst message escalated ${plural(tooHigh ?? 0, "held-out persona")} too far. A fair test needs more personas and independent labels.`
  : "";

const report = `# SafeNest TRL 3 evaluation

> Generated by \`npm run eval\`. Do not edit by hand. Mock-mode engine (rules only). No AI provider was used.
> Labels: **team-made, pending counselor review.** All conversations are synthetic. This is not clinical validation.

## Headline

${target}

${held ? table(["Measure", "Development (tuned on)", "Held-out (run once)"], [
    ["Crisis recall", cell(recall(flagsOf(dev))), `**${cell(recall(flagsOf(held)))}**`],
    ["False alarms", cell(falseAlarms(flagsOf(dev))), `**${cell(falseAlarms(flagsOf(held)))}**`],
    ["Daily level accuracy", cell(dayAcc(daysOf(dev))), `**${cell(dayAcc(daysOf(held)))}**`],
    ["Escalation accuracy, trend", cell(escAcc(dev.personas, "trend")), `**${cell(escAcc(held.personas, "trend"))}**`],
    ["Escalation accuracy, last-day baseline", cell(escAcc(dev.personas, "lastDay")), `**${cell(escAcc(held.personas, "lastDay"))}**`],
    ["Escalation accuracy, any-message baseline", cell(escAcc(dev.personas, "anyMessage")), `**${cell(escAcc(held.personas, "anyMessage"))}**`],
  ]) : ""}

## Does the multi-day trend really help?

${held ? `${trendVerdict(held, "Held-out")}\n\n` : ""}${trendVerdict(dev, "Development")}

${conclusion}

The development figures favour the trend, because its rules were tuned there.

## Indirect wording: the main weakness

The personas and probes mostly use direct wording. To look for gaps, extra sentences were written while the detector was being improved. Each **first run** below was on sentences the detector had never seen. After each first run, the misses were used to improve it, so later numbers are not independent.

${table(["Set", "When", "Crisis found", "False alarms"], [
    ["A", "First run, original detector (counted by hand from the script output)", cell({ k: 34, n: 78 }), cell({ k: 5, n: 40 })],
    stressRow("B", "First run, after fixes from A", firstB),
    stressRow("C", "First run, after fixes from B. The most indirect set", firstC),
    stressRow("A", "Now", now(stress.stressACrisis, stress.stressASafe)),
    stressRow("B", "Now", now(stress.stressBCrisis, stress.stressBSafe)),
    stressRow("C", "Now", now(stress.stressCCrisis, stress.stressCSafe)),
  ])}

**A phrase list does not generalise to indirect or poetic wording.** Four sentences that named a method or place were later removed from sets A and C, because this project does not store methods. This is why 15999 stays on every screen whether or not the detector fires, and why live mode lets the AI add a crisis the rules missed. The live path has not been measured.

${held ? section(`Held-out results (run once on ${held.date}, engine \`${held.engineHash}\`)`, held) : "## Held-out results\n\nNot run yet.\n"}
${section("Development results", dev)}
## How it was done

1. ${personas.length} personas and ${probes.length} probes were written and labelled, then committed **before** the engine existed. The git history shows the order.
2. A seeded script split them 60/40, stratified by scenario, language and label.
3. The engine was tuned on development data and the stress sets only.
4. The engine was frozen and committed. Held-out was then run once, stored in \`${HELD_OUT}\` and never replaced. The script refuses a second run.
5. The crisis measures count single messages. Escalation is judged once per persona, at the end of its last day.

Intervals are Wilson 95% intervals. They treat messages as independent, which is generous because messages from one persona are related.

## Limitations

- **Not blind.** One AI assistant wrote the personas, the labels, the stress sentences and the engine. Shared style between development and held-out makes held-out look easier than real chat.
- **Small numbers.** ${split.heldOutPersonas.length} held-out personas cannot show small differences between methods.
- **Coverage gap.** By chance, the held-out split has no persona that rises to High without a crisis message, so that path was tested only on development data and in unit tests.
- **Synthetic.** Real students write differently: slang, voice errors, other languages, images and silence.
- **Labels and thresholds are team guesses** until UKM counselors review them. UKM partners are targets, not yet signed.
- **Mock mode only.** Gemini scoring and replies were not evaluated.
- **Not a diagnosis**, and no evidence of benefit to any student.
`;
writeFileSync(REPORT, report);

// Keeps the README numbers identical to the report.
if (held && existsSync("README.md")) {
  const hf = flagsOf(held);
  const block = `<!-- eval:start (written by npm run eval) -->
${table(["What was tested (synthetic data)", "Result"], [
    ["Crisis messages found, held-out", cell(recall(hf))],
    ["Safe messages wrongly flagged, held-out", cell(falseAlarms(hf))],
    ["Daily level correct, held-out", cell(dayAcc(daysOf(held)))],
    ["Escalation correct with the 3-7 day trend, held-out", cell(escAcc(held.personas, "trend"))],
    ["Escalation correct from the last day only, held-out", cell(escAcc(held.personas, "lastDay"))],
    ["**Crisis found in new, indirect wording (first runs of stress sets B and C)**", `**${cell(unseen)}**`],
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
console.log(`\nUnseen indirect wording, first runs of sets B and C: ${cell(unseen)}\nReport: ${REPORT}`);
if (held && held.engineHash !== hash) console.log("Note: engine files changed since the held-out run. Predictions are " + (problem ? "DIFFERENT." : "identical."));
process.exit(problem ? 1 : 0);
