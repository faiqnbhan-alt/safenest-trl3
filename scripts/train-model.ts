/**
 * Trains the word model and tunes its thresholds.
 *
 *   npm run model:train
 *
 * Learns only from messages written by Gemini (eval/training.json) and a few neutral ones below.
 * Thresholds are tuned on development data: the original development set, stress sets A to C, and the first
 * student weeks written by Gemini. Held-out data, set D and the second student weeks are never read here.
 */
import { writeFileSync } from "node:fs";
import second from "../eval/independent-second-labels.json";
import { personas, type Escalation, type Level, type Persona } from "../eval/personas";
import { probes } from "../eval/probes";
import split from "../eval/split.json";
import * as stress from "../eval/stress";
import { detectCrisis } from "../src/lib/risk/crisis";
import { applyCrisisFloor, assess } from "../src/lib/risk/engine";
import { KHYRA_MESSAGES } from "../src/lib/khyra";
import { featuresOf, wordModelScore, type ModelScore, type WordModel } from "../src/lib/risk/word-model";
import { runPersona, type PersonaResult } from "./eval-core";
import { readIndependent } from "./independent-core";
import { readTraining, type Label, type TrainingSet } from "./training-core";

const smoke = process.argv.includes("--smoke");
const NEUTRAL = "hi|hello|hey|hai|salam|assalamualaikum|good morning|good night|selamat malam|ok|okay|okay thanks|thanks|thank you|tq|terima kasih|noted|yes|no|ya|tak|boleh|haha|lol|hmm|idk|not sure|entah|nothing much|biasa je|tak ada apa|who are you|what can you do|awak siapa|awak boleh buat apa|test|testing|testing 123|asdf|hello world|bye|see you|jumpa lagi|brb|wait|kejap|what time is it|pukul berapa|the weather is nice|dah makan?|have you eaten?|nak tanya sikit|can I ask something|just trying this app".split("|");

interface Example { features: Map<string, number>; y: number[]; group: number; label: Label; text: string; weight: number }
const example = (label: Label, text: string, group: number, weight = 1): Example => ({ weight, features: featuresOf(text), y: [label !== "low" ? 1 : 0, label === "high" || label === "crisis" ? 1 : 0, label === "crisis" ? 1 : 0], group, label, text });

function smokeSet(): TrainingSet {
  const batches: TrainingSet["batches"] = {};
  [...stress.stressACrisis, ...stress.stressASafe].forEach((t, i) => { (batches[`en-${i % 7}`] ??= { theme: "", voice: "", messages: [] }).messages.push([i < stress.stressACrisis.length ? "crisis" : "low", t]); });
  return { author: "", date: "", dropped: 0, batches };
}
const set = smoke ? smokeSet() : readTraining();
if (!set) throw new Error("Run npm run model:collect first.");
const FOLDS = 7;
/** The warning-sign batches hold many crisis messages, so each counts half. Otherwise the model would expect a crisis too often. */
const examples = Object.entries(set.batches).flatMap(([key, b], i) => b.messages.map(([label, text]) => example(label, text, i % FOLDS, key.startsWith("sign-") && label === "crisis" ? 0.5 : 1)));
const neutral = NEUTRAL.map((t) => example("low", t, -1));

/** A small seeded random generator, so that training always gives the same model. */
function seeded(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
interface Options { l2: number; epochs: number }
function train(data: Example[], { l2, epochs }: Options, keep = Infinity): WordModel {
  const count = new Map<string, number>();
  for (const e of data) for (const f of e.features.keys()) count.set(f, (count.get(f) ?? 0) + 1);
  const names = [...count].filter(([, n]) => n >= 3).map(([f]) => f);
  const index = new Map(names.map((f, i) => [f, i]));
  const rows = data.map((e) => { const known = [...e.features].filter(([f]) => index.has(f)); return { ids: known.map(([f]) => index.get(f)!), values: known.map(([, v]) => v), y: e.y, weight: e.weight }; });
  const W = [0, 1, 2].map(() => new Float64Array(names.length)), G = [0, 1, 2].map(() => new Float64Array(names.length));
  const bias = [0, 0, 0], biasG = [0, 0, 0], random = seeded(15999), RATE = 0.25;
  const order = rows.map((_, i) => i);
  for (let epoch = 0; epoch < epochs; epoch++) {
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j]!, order[i]!]; }
    for (const r of order) {
      const { ids, values, y, weight } = rows[r]!;
      for (let k = 0; k < 3; k++) {
        const w = W[k]!, g2 = G[k]!;
        let z = bias[k]!;
        for (let j = 0; j < ids.length; j++) z += w[ids[j]!]! * values[j]!;
        const error = (1 / (1 + Math.exp(-z)) - y[k]!) * weight;
        for (let j = 0; j < ids.length; j++) { const i = ids[j]!, g = error * values[j]! + l2 * w[i]!; g2[i]! += g * g; w[i]! -= (RATE * g) / Math.sqrt(g2[i]! + 1e-8); }
        biasG[k]! += error * error; bias[k]! -= (RATE * error) / Math.sqrt(biasG[k]! + 1e-8);
      }
    }
  }
  const SCALE = 50;
  const strength = (i: number) => Math.max(...W.map((w) => Math.abs(w[i]!)));
  const weights = Object.fromEntries(names.map((f, i) => ({ f, i, s: strength(i) })).sort((a, b) => b.s - a.s).slice(0, keep).map(({ f, i }) => [f, W.map((w) => Math.round(w[i]! * SCALE))]));
  return { scale: SCALE, bias: bias.map((b) => Math.round(b * SCALE)), weights };
}

const pct = (k: number, n: number) => `${k}/${n} (${n ? Math.round((100 * k) / n) : 0}%)`;
const share = <T>(xs: T[], ok: (x: T) => boolean) => (xs.length ? xs.filter(ok).length / xs.length : 0);

// ---------- 1. Settings, chosen by cross-validation on whole batches ----------
const GRID: Options[] = [{ l2: 1e-5, epochs: 8 }, { l2: 1e-4, epochs: 15 }, { l2: 1e-3, epochs: 15 }, { l2: 3e-3, epochs: 20 }];
let best = { loss: Infinity, options: GRID[0]!, scores: [] as { e: Example; p: ModelScore }[] };
for (const options of smoke ? GRID.slice(0, 1) : GRID) {
  const scores = Array.from({ length: FOLDS }, (_, fold) => {
    const m = train([...examples.filter((e) => e.group !== fold), ...neutral], options);
    return examples.filter((e) => e.group === fold).map((e) => ({ e, p: wordModelScore(e.text, m) }));
  }).flat();
  const loss = scores.reduce((sum, { e, p }) => sum - [p.medium, p.high, p.crisis].reduce((s, q, k) => s + Math.log(Math.max(1e-6, e.y[k] ? q : 1 - q)), 0), 0) / scores.length;
  console.log(`cross-validation ${JSON.stringify(options)}: loss ${loss.toFixed(3)}, level right ${Math.round(100 * share(scores, ({ e, p }) => (p.medium >= 0.5 ? 1 : 0) + (p.high >= 0.5 ? 1 : 0) === e.y[0]! + e.y[1]!))}%`);
  if (loss < best.loss) best = { loss, options, scores };
}
const rulesOn = best.scores.map(({ e }) => detectCrisis(e.text).fired);
console.log(`rules alone on the same messages: crisis ${pct(best.scores.filter(({ e }, i) => e.label === "crisis" && rulesOn[i]).length, examples.filter((e) => e.label === "crisis").length)}`);
for (const t of [0.5, 0.7, 0.8, 0.9, 0.95]) {
  const flagged = (label: Label) => pct(best.scores.filter(({ e, p }, i) => e.label === label && (rulesOn[i] || p.crisis >= t)).length, examples.filter((e) => e.label === label).length);
  console.log(`  rules + model, crisis threshold ${t}: crisis ${flagged("crisis")}, flagged by mistake: high ${flagged("high")}, medium ${flagged("medium")}, low ${flagged("low")}`);
}

// ---------- 2. Final model ----------
const model = train([...examples, ...neutral], best.options, 6000);
const json = JSON.stringify(model).replace(/\],"/g, '],\n"');
console.log(`final model: ${Object.keys(model.weights).length} features, ${Math.round(json.length / 1024)} KB, settings ${JSON.stringify(best.options)}`);
for (const [k, name] of ["medium", "high", "crisis"].entries()) console.log(`  strongest words for ${name}: ${Object.entries(model.weights).filter(([f]) => f.startsWith("w:")).sort((a, b) => b[1][k]! - a[1][k]!).slice(0, 14).map(([f]) => f.slice(2)).join(", ")}`);

// ---------- 3. Thresholds, tuned on development data ----------
const held = new Set([...split.heldOutPersonas, ...split.heldOutProbes]);
const dev = personas.filter((p) => !held.has(p.id));
const LETTER: Record<string, Level> = { L: "low", M: "medium", H: "high" };
const opinions = second.labels as Record<string, { days: string; escalation: string }>;
const gemini: Persona[] = (readIndependent()?.students ?? []).filter((s) => !s.excluded);
const mine: Persona[] = gemini.map((s) => ({ ...s, escalation: opinions[s.id]!.escalation as Escalation, days: s.days.map((d, i) => ({ ...d, level: LETTER[opinions[s.id]!.days[i]!]! })) }));
const safe = [...dev.flatMap((p) => p.days.flatMap((d) => d.messages.filter((m) => !m.crisis).map((m) => m.text))), ...probes.filter((p) => !p.crisis && !held.has(p.id)).map((p) => p.text), ...stress.stressASafe, ...stress.stressBSafe, ...stress.stressCSafe];
const indirect = [...stress.stressACrisis, ...stress.stressBCrisis, ...stress.stressCCrisis];
const cache = new Map<string, ModelScore>();
const score = (t: string) => cache.get(t) ?? cache.set(t, wordModelScore(t, model)).get(t)!;
type Limits = { medium: number; high: number; crisis: number };
const OFF: Limits = { medium: 2, high: 2, crisis: 2 };
function measure(t: Limits) {
  const run = (ps: Persona[]): PersonaResult[] => ps.map((p) => runPersona(p, (text) => { const a = assess(text, score(text), t); return applyCrisisFloor(a.score, a.crisis.fired); }));
  const days = (rs: PersonaResult[]) => share(rs.flatMap((r) => r.days), (d) => d.expected === d.predicted), ends = (rs: PersonaResult[]) => share(rs, (r) => r.trend === r.expected);
  const [a, b, c] = [run(gemini), run(mine), run(dev)];
  const fired = (text: string) => assess(text, score(text), t).crisis.fired;
  return { t, geminiDays: days(a), secondDays: days(b), devDays: days(c), geminiEnds: ends(a), secondEnds: ends(b), devEnds: ends(c), alarms: share(safe, fired), found: share(indirect, fired) };
}
const goal = (m: ReturnType<typeof measure>) => (m.geminiDays + m.secondDays) / 2 + m.devDays + 0.5 * ((m.geminiEnds + m.secondEnds) / 2 + m.devEnds);
const show = (m: ReturnType<typeof measure>) => `${JSON.stringify(m.t)} days: Gemini ${(100 * m.geminiDays).toFixed(0)} second ${(100 * m.secondDays).toFixed(0)} dev ${(100 * m.devDays).toFixed(0)} | escalation: ${(100 * m.geminiEnds).toFixed(0)} ${(100 * m.secondEnds).toFixed(0)} ${(100 * m.devEnds).toFixed(0)} | crisis found in A-C ${(100 * m.found).toFixed(0)}, false alarms ${(100 * m.alarms).toFixed(1)}`;
console.log("development data, rules alone:\n ", show(measure(OFF)));
// First the crisis threshold: the lowest one that keeps false alarms at 4% or less.
const crisisSteps = smoke ? [0.5] : [0.5, 0.6, 0.7, 0.8, 0.85, 0.9, 0.93, 0.95, 0.97, 0.99];
const missedByRules = indirect.filter((t) => !detectCrisis(t).fired);
const byCrisis = crisisSteps.map((crisis) => ({ crisis, m: measure({ medium: 2, high: 2, crisis }) }));
for (const { crisis, m } of byCrisis) console.log(`  crisis threshold ${crisis}: false alarms ${(100 * m.alarms).toFixed(1)}%, found ${missedByRules.filter((x) => score(x).crisis >= crisis).length} of the ${missedByRules.length} messages the rules miss in A-C`);
const crisisLimit = (byCrisis.find(({ m }) => m.alarms <= 0.04) ?? byCrisis.at(-1)!).crisis;
// Then the level thresholds, by daily levels and escalation.
const steps = smoke ? [0.5] : [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95];
const tried = steps.flatMap((medium) => steps.map((high) => measure({ medium, high, crisis: crisisLimit }))).sort((x, y) => goal(y) - goal(x));
console.log("best level settings:");
for (const m of tried.slice(0, 5)) console.log(" ", show(m));
const chosen = tried[0]!.t;
console.log("CHOSEN", JSON.stringify(chosen));
console.log("Khyra:", KHYRA_MESSAGES.map((m) => { const a = assess(m, score(m), chosen); return `${a.crisis.fired ? "CRISIS" : a.score.risk}`; }).join(" "));
console.log("safe development messages flagged:", JSON.stringify(safe.filter((t) => assess(t, score(t), chosen).crisis.fired && !detectCrisis(t).fired)));
if (!smoke) writeFileSync("src/config/word-model.json", `${json}\n`);
