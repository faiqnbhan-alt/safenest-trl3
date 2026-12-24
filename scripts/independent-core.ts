/** Student weeks written and labelled by another AI model. Shared by the script that makes them and the report. */
import { existsSync, readFileSync } from "node:fs";
import type { Escalation, Lang, Level, Scenario } from "../eval/personas";

/** Set 1 was used to tune version 2. Set 2 was written after version 2 was frozen. */
export type StudentSet = 1 | 2;
export const independentFile = (set: StudentSet) => (set === 1 ? "eval/independent.json" : "eval/independent-2.json");
export const secondLabelsFile = (set: StudentSet) => (set === 1 ? "eval/independent-second-labels.json" : "eval/independent-2-second-labels.json");
export interface IndependentStudent {
  id: string; lang: Lang; scenario: Scenario; escalation: Escalation;
  days: { level: Level; messages: { text: string; crisis: boolean }[] }[];
  /** Why this student is left out of the results. Decided before the rules were run. */
  excluded?: string;
}
export interface IndependentSet { author: string; date: string; notes: string[]; edits?: string; students: IndependentStudent[] }
const read = <T>(file: string) => (existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : null);
export const readIndependent = (set: StudentSet = 1) => read<IndependentSet>(independentFile(set));
export interface SecondLabels { by: string; how: string; labels: Record<string, { days: string; escalation: Escalation }> }
export const readSecondLabels = (set: StudentSet) => read<SecondLabels>(secondLabelsFile(set));

/** Finds labels that contradict the guide's own fixed rules about crisis messages. */
export function labelProblem({ days, escalation }: Pick<IndependentStudent, "days" | "escalation">): string | null {
  const crisisDays = days.map((d) => d.messages.some((m) => m.crisis));
  if (days.some((d, i) => crisisDays[i] && d.level !== "high")) return "a day with a crisis message is not labelled High";
  if (crisisDays.at(-1) !== (escalation === "crisis")) return "the crisis escalation does not match the last day's messages";
  if (!crisisDays.at(-1) && crisisDays.includes(true) && escalation !== "high") return "an earlier crisis message should keep the escalation High";
  return null;
}
