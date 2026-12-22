import { expect, it } from "vitest";
import { buildKhyraWeek } from "@/lib/khyra";

it("Khyra's week goes Day 1 Low, Day 4 Medium, Day 7 High through the real engine", () => {
  const { days, handoff } = buildKhyraWeek();
  expect([1, 4, 7].map((n) => days[n - 1]!.trend.level)).toEqual(["low", "medium", "high"]);
  expect(days.some((d) => d.summary.crisis)).toBe(false);
  expect(handoff.overall).toBe("high");
  expect(JSON.stringify(handoff)).not.toContain("failure");
});
