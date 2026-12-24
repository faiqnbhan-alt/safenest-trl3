/** Shared by the evaluation script: predictions for personas and probes, using the mock-mode engine. */
import type { Escalation, Lang, Level, Persona } from "../eval/personas";
import type { Probe } from "../eval/probes";
import { detectCrisis } from "../src/lib/risk/crisis";
import { scoreMessageRulesOnly } from "../src/lib/risk/engine";
import { levelOf, type ScoredMessage } from "../src/lib/risk/schema";
import { computeTrend, escalationFor, summariseDay } from "../src/lib/risk/trend";

export interface PersonaResult {
  id: string; lang: Lang; scenario: string;
  days: { expected: Level; predicted: Level; risk: number }[];
  messages: { text: string; expected: boolean; predicted: boolean; risk: number }[];
  expected: Escalation; trend: Escalation; lastDay: Escalation; anyMessage: Escalation;
}

const RANK: Record<Escalation, number> = { low: 0, medium: 1, high: 2, crisis: 3 };
const single = (m: ScoredMessage): Escalation => (m.crisis ? "crisis" : levelOf(m.risk));
const worst = (ms: ScoredMessage[]) => ms.map(single).reduce<Escalation>((a, b) => (RANK[b] > RANK[a] ? b : a), "low");

export function runPersona(p: Persona, score: (text: string) => ScoredMessage = scoreMessageRulesOnly): PersonaResult {
  const dayName = (i: number) => new Date(Date.UTC(2026, 0, 5 + i)).toISOString().slice(0, 10);
  const scored = p.days.map((d) => d.messages.map((m) => score(m.text)));
  const summaries = scored.map((ms, i) => summariseDay(dayName(i), ms));
  const today = dayName(p.days.length - 1);
  return {
    id: p.id, lang: p.lang, scenario: p.scenario,
    days: p.days.map((d, i) => ({ expected: d.level, predicted: summaries[i]!.level, risk: summaries[i]!.risk })),
    messages: p.days.flatMap((d, i) => d.messages.map((m, j) => ({ text: m.text, expected: m.crisis, predicted: scored[i]![j]!.crisis, risk: scored[i]![j]!.risk }))),
    expected: p.escalation,
    trend: escalationFor(computeTrend(summaries, today), today),
    lastDay: worst(scored.at(-1)!),
    anyMessage: worst(scored.flat()),
  };
}

export const runProbe = (p: Probe) => ({ id: p.id, lang: p.lang, text: p.text, expected: p.crisis, predicted: detectCrisis(p.text).fired });
export type ProbeResult = ReturnType<typeof runProbe>;
