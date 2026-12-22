import { describe, expect, it } from "vitest";
import { applyCrisisFloor, scoreMessageOffline } from "@/lib/risk/engine";
import { scoreWithRules } from "@/lib/risk/score-rules";
import { levelOf, scoreSchema } from "@/lib/risk/schema";

const level = (t: string) => levelOf(scoreMessageOffline(t).risk);

describe("rule-based scorer", () => {
  it.each(["had a great day with friends", "makan sedap hari ni", "a bit tired lah", "", "???"])("Low: %s", (t) => expect(level(t)).toBe("low"));
  it.each(["I couldn't sleep and I keep crying", "saya sedih sangat minggu ni", "so anxious weh, tak boleh fokus"])("Medium: %s", (t) => expect(level(t)).toBe("medium"));
  it.each(["I feel completely hopeless", "saya rasa diri saya tak berguna", "rasa hopeless, dah putus asa"])("High: %s", (t) => expect(level(t)).toBe("high"));

  it("does not count negated feelings", () => {
    expect(level("I'm not sad today")).toBe("low");
    expect(level("tak sedih pun")).toBe("low");
  });
  it("does not let kind words hide a severe statement", () => expect(scoreWithRules("I feel worthless but I'm fine, okay, good, happy").risk).toBeGreaterThanOrEqual(55));
  it("scores insults aimed at others below the same word aimed at oneself", () =>
    expect(scoreWithRules("the printer is useless").risk).toBeLessThan(scoreWithRules("I feel useless").risk));
  it("always returns data that passes the schema", () => {
    for (const t of ["", "🙂", "x".repeat(1000), "exam family money friends sleep work sad"]) expect(scoreSchema.safeParse(scoreWithRules(t)).success).toBe(true);
  });
  it("finds stress topics", () => expect(scoreWithRules("exam esok, duit pun habis").topics).toEqual(expect.arrayContaining(["study", "money"])));
});

it("crisis can raise a score but nothing can lower it", () => {
  const calm = { mood: "happy" as const, topics: [], risk: 1, confidence: 0.99 };
  expect(applyCrisisFloor(calm, true)).toMatchObject({ crisis: true, risk: 95 });
  expect(applyCrisisFloor(calm, false).risk).toBe(1);
});
