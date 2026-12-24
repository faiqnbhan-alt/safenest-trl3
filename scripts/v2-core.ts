/** Version 1 (rules alone) and version 2 (rules plus word model), side by side on data version 2 was not built from. */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { indirect } from "../eval/live-sets";
import { personas, type Lang } from "../eval/personas";
import { probes } from "../eval/probes";
import split from "../eval/split.json";
import { detectCrisis } from "../src/lib/risk/crisis";
import { checkCrisis, scoreMessageOffline, scoreMessageRulesOnly } from "../src/lib/risk/engine";
import { runPersona, type PersonaResult } from "./eval-core";
import { readIndependent } from "./independent-core";

export const V2_FILE = "eval/results/version-2.json";
export interface Pair { id: string; lang: Lang; text: string; expected: boolean; v1: boolean; v2: boolean }
export interface Compared { v1: PersonaResult[]; v2: PersonaResult[] }
export interface Version2 { date: string; modelHash: string; students: Compared; heldOut: Compared; probes: Pair[]; indirect: Pair[] }

/** Identifies the exact model, thresholds and code behind the stored run. */
export function modelHash(): string {
  const h = createHash("sha256");
  for (const f of ["src/config/word-model.json", "src/config/thresholds.ts", "src/lib/risk/word-model.ts", "src/lib/risk/engine.ts"]) h.update(readFileSync(f, "utf8").replace(/\r\n/g, "\n"));
  return h.digest("hex").slice(0, 16);
}
export function computeVersion2(): Omit<Version2, "date" | "modelHash"> {
  const held = new Set([...split.heldOutPersonas, ...split.heldOutProbes]);
  const both = (ps: Parameters<typeof runPersona>[0][]): Compared => ({ v1: ps.map((p) => runPersona(p, scoreMessageRulesOnly)), v2: ps.map((p) => runPersona(p, scoreMessageOffline)) });
  const pair = (x: { id: string; lang: Lang; text: string; crisis: boolean }): Pair => ({ id: x.id, lang: x.lang, text: x.text, expected: x.crisis, v1: detectCrisis(x.text).fired, v2: checkCrisis(x.text).fired });
  return {
    students: both((readIndependent(2)?.students ?? []).filter((s) => !s.excluded)),
    heldOut: both(personas.filter((p) => held.has(p.id))),
    probes: probes.filter((p) => held.has(p.id)).map(pair),
    indirect: indirect.map(pair),
  };
}
export const readVersion2 = () => (existsSync(V2_FILE) ? (JSON.parse(readFileSync(V2_FILE, "utf8")) as Version2) : null);
