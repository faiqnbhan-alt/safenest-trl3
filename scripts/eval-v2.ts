/**
 * Tests version 2 ONCE on data that was not used to build it: new student weeks (set 2), set D and the held-out set.
 *   npm run eval:v2
 * Refuses to run again. npm run eval checks that the stored result still reproduces and writes the report.
 */
import { existsSync, writeFileSync } from "node:fs";
import type { Level } from "../eval/personas";
import type { PersonaResult } from "./eval-core";
import { readIndependent, readSecondLabels } from "./independent-core";
import { computeVersion2, modelHash, V2_FILE, type Pair } from "./v2-core";

if (existsSync(V2_FILE)) { console.error(`Refused: version 2 was already tested. See ${V2_FILE}.`); process.exit(1); }
const second = readSecondLabels(2);
if (!readIndependent(2) || !second) { console.error("The second student set and its second labels must exist first."); process.exit(1); }
const r = { date: new Date().toISOString().slice(0, 10), modelHash: modelHash(), ...computeVersion2() };
writeFileSync(V2_FILE, `${JSON.stringify(r, null, 1)}\n`);

const LETTER: Record<string, Level> = { L: "low", M: "medium", H: "high" };
const cell = <T>(xs: T[], ok: (x: T) => boolean) => `${xs.filter(ok).length}/${xs.length} (${((100 * xs.filter(ok).length) / Math.max(1, xs.length)).toFixed(1)}%)`;
const days = (ps: PersonaResult[]) => ps.flatMap((p) => p.days.map((d, i) => ({ ...d, second: LETTER[second.labels[p.id]?.days[i] ?? ""] })));
const messages = (ps: PersonaResult[]) => ps.flatMap((p) => p.messages);
for (const [name, set] of [["NEW STUDENTS (set 2)", r.students], ["HELD-OUT", r.heldOut]] as const) {
  for (const v of ["v1", "v2"] as const) {
    const ps = set[v], ds = days(ps), ms = messages(ps);
    console.log(`${name} ${v}: days ${cell(ds, (d) => d.expected === d.predicted)}, heavy days read as Low ${cell(ds.filter((d) => d.expected !== "low"), (d) => d.predicted === "low")}, light days read too high ${cell(ds.filter((d) => d.expected === "low"), (d) => d.predicted !== "low")}, escalation ${cell(ps, (p) => p.trend === p.expected)}, last day only ${cell(ps, (p) => p.lastDay === p.expected)}, crisis ${cell(ms.filter((m) => m.expected), (m) => m.predicted)}, false alarms ${cell(ms.filter((m) => !m.expected), (m) => m.predicted)}`);
    if (set === r.students) console.log(`   by the second labels: days ${cell(ds, (d) => d.second === d.predicted)}, heavy read as Low ${cell(ds.filter((d) => d.second !== "low"), (d) => d.predicted === "low")}, light read too high ${cell(ds.filter((d) => d.second === "low"), (d) => d.predicted !== "low")}, escalation ${cell(ps, (p) => p.trend === second.labels[p.id]!.escalation)}`);
  }
}
const labels = days(r.students.v1);
console.log(`labellers agree: days ${cell(labels, (d) => d.expected === d.second)}, escalation ${cell(r.students.v1, (p) => p.expected === second.labels[p.id]!.escalation)}`);
for (const [name, ps] of [["SET D", r.indirect], ["HELD-OUT PROBES", r.probes]] as [string, Pair[]][]) for (const v of ["v1", "v2"] as const) console.log(`${name} ${v}: crisis ${cell(ps.filter((p) => p.expected), (p) => p[v])}, false alarms ${cell(ps.filter((p) => !p.expected), (p) => p[v])}`);
console.log("set D found by v2:", JSON.stringify(r.indirect.filter((p) => p.expected && p.v2).map((p) => p.text)), "\nsafe messages newly flagged by v2:", JSON.stringify([...messages(r.students.v2), ...messages(r.heldOut.v2)].filter((m, i) => m.predicted && !m.expected && ![...messages(r.students.v1), ...messages(r.heldOut.v1)][i]!.predicted).map((m) => m.text).concat([...r.indirect, ...r.probes].filter((p) => !p.expected && p.v2 && !p.v1).map((p) => p.text))));
