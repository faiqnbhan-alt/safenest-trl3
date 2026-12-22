/** The hand-off is a SIMULATION. Nothing here contacts UKM or anyone else. */
import type { Level, Topic } from "@/lib/risk/schema";
import type { Trend } from "@/lib/risk/trend";

export interface HandoffSummary {
  simulated: true;
  overall: Level;
  days: { day: string; level: Level }[];
  topics: Topic[];
  crisisThisWeek: boolean;
}

/** What a counselor would see. Built field by field so nothing else can slip in. */
export function buildSummary(trend: Trend): HandoffSummary {
  const topics = new Map<Topic, number>();
  for (const d of trend.days) for (const t of d.topics) topics.set(t, (topics.get(t) ?? 0) + d.risk);
  return {
    simulated: true,
    overall: trend.level,
    days: trend.days.map(({ day, level }) => ({ day, level })),
    topics: [...topics].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t),
    crisisThisWeek: trend.crisisInWindow,
  };
}

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function simulatedCaseCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `SIM-${[...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join("")}`;
}
