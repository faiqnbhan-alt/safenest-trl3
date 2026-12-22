import { describe, expect, it } from "vitest";
import { computeTrend, escalationFor, summariseDay, type DaySummary } from "@/lib/risk/trend";
import type { ScoredMessage } from "@/lib/risk/schema";

const RISK = { L: 15, M: 45, H: 75, C: 95 } as const;
const day = (i: number) => `2026-03-${String(i).padStart(2, "0")}`;
/** "LLM" = Low, Low, Medium on consecutive days. "-" is a day with no messages. C is a crisis day. */
const week = (pattern: string): { days: DaySummary[]; today: string } => ({
  days: [...pattern].flatMap((c, i) => {
    if (c === "-") return [];
    const msg: ScoredMessage = { mood: "calm", topics: ["study"], risk: RISK[c as keyof typeof RISK], confidence: 1, crisis: c === "C" };
    return [summariseDay(day(i + 1), [msg])];
  }),
  today: day(pattern.length),
});
const run = (pattern: string) => {
  const { days, today } = week(pattern);
  const trend = computeTrend(days, today);
  return { trend, escalation: escalationFor(trend, today) };
};

describe("trend and escalation", () => {
  it.each([
    ["LLLL", "low", "steady"], ["LMLL", "low", "one hard day then calm"], ["LMLLL", "low", "vent, then calm"],
    ["LLMMM", "medium", "several hard days"], ["LLMMHH", "high", "rising to severe"], ["MHMLLL", "low", "recovered"],
    ["LLH", "medium", "one severe day is not a trend"], ["H", "medium", "no High from a single day"], ["L", "low", "first day"],
    ["CMMLL", "high", "earlier crisis keeps the offer open"], ["LLC", "crisis", "crisis today"], ["C", "crisis", "crisis on the first day"],
    ["CLLL", "high", "calm days do not erase a crisis within the week"], ["CLLLLLL", "high", "crisis still inside seven days"],
    ["CLLLLLLL", "low", "crisis older than seven days"], ["M--M-H", "high", "missing days are skipped, not calm"],
  ])("%s -> %s (%s)", (pattern, expected) => expect(run(pattern).escalation).toBe(expected));

  it("marks fewer than three days as early", () => {
    expect(run("LL").trend.early).toBe(true);
    expect(run("LLL").trend.early).toBe(false);
  });
  it("ignores days in the future", () => {
    const { days } = week("LLC");
    expect(computeTrend(days, day(2)).crisisInWindow).toBe(false);
  });
  it("handles no data", () => expect(computeTrend([], day(1))).toMatchObject({ level: "low", early: true, days: [] }));
});

it("weights the worst message of the day over the average", () => {
  const m = (risk: number): ScoredMessage => ({ mood: "sad", topics: [], risk, confidence: 1, crisis: false });
  expect(summariseDay(day(1), [m(10), m(10), m(80)]).level).toBe("high");
});
