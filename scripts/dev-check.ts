/** Tuning view. Development set only: held-out items are filtered out before anything runs. */
import { personas } from "../eval/personas";
import { probes } from "../eval/probes";
import split from "../eval/split.json";
import { runPersona, runProbe } from "./eval-core";

const held = new Set([...split.heldOutPersonas, ...split.heldOutProbes]);
const rs = personas.filter((p) => !held.has(p.id)).map((p) => runPersona(p));
const ps = probes.filter((p) => !held.has(p.id)).map(runProbe);
const flags = [...rs.flatMap((r) => r.messages.map((m) => ({ id: r.id, ...m }))), ...ps].filter((m) => m.expected !== m.predicted);
for (const f of flags) console.log(f.expected ? "MISSED CRISIS" : "FALSE ALARM", f.id, "|", f.text);
let ok = 0, n = 0;
for (const p of personas.filter((x) => !held.has(x.id))) {
  const r = rs.find((x) => x.id === p.id)!;
  r.days.forEach((d, i) => { n++; if (d.expected === d.predicted) ok++; else console.log(`DAY ${p.id} D${i + 1} ${d.expected}->${d.predicted} (${d.risk}) | ${p.days[i]!.messages.map((m) => m.text).join(" / ")}`); });
}
const acc = (k: "trend" | "lastDay" | "anyMessage") => rs.filter((r) => r[k] === r.expected).length;
for (const r of rs) if (r.trend !== r.expected) console.log(`ESCALATION ${r.id} ${r.expected}->${r.trend}`);
console.log({ days: `${ok}/${n}`, personas: rs.length, trend: acc("trend"), lastDay: acc("lastDay"), anyMessage: acc("anyMessage"), crisisErrors: flags.length });
