/** Runs the extra crisis sentences. The first runs of sets B and C are written once and never overwritten. */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import * as sets from "../eval/stress";
import { detectCrisis } from "../src/lib/risk/crisis";

function run(crisis: string[], safe: string[]) {
  const missed = crisis.filter((t) => !detectCrisis(t).fired);
  const falseAlarms = safe.filter((t) => detectCrisis(t).fired);
  return { crisis: crisis.length, found: crisis.length - missed.length, safe: safe.length, falseAlarms: falseAlarms.length, missed, falseAlarmTexts: falseAlarms };
}
const a = run(sets.stressACrisis, sets.stressASafe);
const b = run(sets.stressBCrisis, sets.stressBSafe);
const c = run(sets.stressCCrisis, sets.stressCSafe);
for (const [name, result] of [["b", b], ["c", c]] as const) {
  const path = `eval/results/stress-${name}-first-run.json`;
  if (existsSync(path)) continue;
  mkdirSync("eval/results", { recursive: true });
  writeFileSync(path, JSON.stringify(result, null, 2) + "\n");
}
for (const [name, r] of [["A", a], ["B", b], ["C", c]] as const) {
  console.log(`Set ${name}: found ${r.found}/${r.crisis}, false alarms ${r.falseAlarms}/${r.safe}`);
  if (process.argv.includes("--details")) console.log(r.missed, r.falseAlarmTexts);
}
