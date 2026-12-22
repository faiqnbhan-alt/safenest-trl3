import { THRESHOLDS } from "@/config/thresholds";
import { levelOf, type Escalation, type Level, type ScoredMessage, type Topic } from "./schema";

export interface DaySummary {
  /** Calendar day, YYYY-MM-DD. */
  day: string;
  risk: number;
  level: Level;
  crisis: boolean;
  messages: number;
  topics: Topic[];
}

export interface Trend {
  level: Level;
  /** True when there is not yet enough data for a 3-7 day trend. */
  early: boolean;
  /** True when a crisis message appears anywhere in the window. */
  crisisInWindow: boolean;
  days: DaySummary[];
  reason: "crisis" | "severe_and_persistent" | "several_hard_days" | "recovered" | "steady" | "one_hard_day" | "too_early";
}

export function summariseDay(day: string, messages: ScoredMessage[]): DaySummary {
  const { maxWeight } = THRESHOLDS.daily;
  const risks = messages.map((m) => m.risk);
  const max = Math.max(0, ...risks);
  const mean = risks.length ? risks.reduce((a, b) => a + b, 0) / risks.length : 0;
  const crisis = messages.some((m) => m.crisis);
  const risk = crisis ? THRESHOLDS.crisisRisk : Math.round(maxWeight * max + (1 - maxWeight) * mean);
  const count = new Map<Topic, number>();
  for (const m of messages) for (const t of m.topics) count.set(t, (count.get(t) ?? 0) + Math.max(1, m.risk));
  const topics = [...count].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t);
  return { day, risk, level: levelOf(risk), crisis, messages: messages.length, topics };
}

const toDayNumber = (day: string) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);

/** Combines daily summaries into one level. Days without messages are skipped, not treated as calm. */
export function computeTrend(allDays: DaySummary[], today: string): Trend {
  const cfg = THRESHOLDS.trend;
  const end = toDayNumber(today);
  const days = allDays
    .filter((d) => d.messages > 0 && toDayNumber(d.day) <= end && toDayNumber(d.day) > end - cfg.windowDays)
    .sort((a, b) => a.day.localeCompare(b.day));

  const early = days.length < cfg.minDaysForTrend;
  const crisisInWindow = days.some((d) => d.crisis);
  const elevated = days.filter((d) => d.level !== "low");
  const last = (n: number) => days.slice(-n);
  const base = { early, crisisInWindow, days };

  if (crisisInWindow) return { ...base, level: "high", reason: "crisis" };

  const calmEnd = days.length >= cfg.calmDaysForRecovery && last(cfg.calmDaysForRecovery).every((d) => d.level === "low");
  if (calmEnd) return { ...base, level: "low", reason: elevated.length ? "recovered" : "steady" };

  const recentSevere = last(cfg.recentDays).some((d) => d.level === "high");
  if (!early && recentSevere && elevated.length >= cfg.elevatedDaysForHigh) return { ...base, level: "high", reason: "severe_and_persistent" };

  const recentElevated = last(3).filter((d) => d.level !== "low").length;
  if (recentElevated >= cfg.elevatedDaysForMedium || recentSevere) return { ...base, level: "medium", reason: "several_hard_days" };

  if (elevated.length) return { ...base, level: "low", reason: "one_hard_day" };
  return { ...base, level: "low", reason: early ? "too_early" : "steady" };
}

/** What SafeNest should be offering now. A crisis message today always wins. */
export function escalationFor(trend: Trend, today: string): Escalation {
  return trend.days.some((d) => d.day === today && d.crisis) ? "crisis" : trend.level;
}
