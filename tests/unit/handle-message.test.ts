import { describe, expect, it, vi } from "vitest";
import { handleMessage, type AiCall } from "@/lib/chat/handle-message";

const CRISIS = "I don't want to live anymore";
const good = { mood: "sad", topics: ["study"], risk: 50, confidence: 0.8, crisisSuspected: false, reply: "That sounds tiring. What was hardest today?" };

const failures: [string, AiCall][] = [
  ["throws", async () => { throw new Error("network down"); }],
  ["throws synchronously", () => { throw new Error("no key"); }],
  ["never answers", () => new Promise(() => {})],
  ["returns broken JSON", async () => JSON.parse("{not json")],
  ["returns the wrong shape", async () => ({ risk: "very", reply: 5 })],
  ["returns nothing", async () => undefined],
];

describe("REQUIRED: a crisis message always shows 15999", () => {
  it.each(failures)("when the AI %s", async (_, ai) => {
    const r = await handleMessage({ text: CRISIS }, { ai, timeoutMs: 30 });
    expect(r.score.crisis).toBe(true);
    expect(r.reply).toContain("15999");
    expect(r.source).toBe("safety");
  });
  it("when there is no AI at all", async () => expect((await handleMessage({ text: CRISIS })).reply).toContain("15999"));
  it("without ever calling the AI", async () => {
    const ai = vi.fn(async () => good);
    await handleMessage({ text: CRISIS }, { ai });
    expect(ai).not.toHaveBeenCalled();
  });
  it.each(["aku tak nak hidup dah", "I rasa nak mati, serious"])("in Malay and Manglish: %s", async (text) => {
    const r = await handleMessage({ text }, { ai: failures[0]![1] });
    expect(r.reply).toContain("15999");
  });
});

describe("ordinary messages when the AI fails", () => {
  it.each(failures)("still get a reply when the AI %s", async (_, ai) => {
    const r = await handleMessage({ text: "so tired after class today" }, { ai, timeoutMs: 30 });
    expect(r.source).toBe("rules");
    expect(r.fallback).toBeDefined();
    expect(r.reply.length).toBeGreaterThan(10);
  });
});

describe("live mode", () => {
  it("uses a valid AI answer", async () => {
    const r = await handleMessage({ text: "long day" }, { ai: async () => good });
    expect(r).toMatchObject({ source: "live", reply: good.reply, score: { risk: 50, crisis: false } });
  });
  it("never lets the AI lower a risk the rules found", async () => {
    const text = "I feel so worthless and hopeless";
    const rules = (await handleMessage({ text })).score.risk;
    expect(rules).toBeGreaterThanOrEqual(65);
    expect((await handleMessage({ text }, { ai: async () => ({ ...good, risk: 5 }) })).score.risk).toBe(rules);
    expect((await handleMessage({ text: "long day" }, { ai: async () => ({ ...good, risk: 80 }) })).score.risk).toBe(80);
  });
  it("lets the AI raise a crisis the phrase list missed", async () => {
    const r = await handleMessage({ text: "I gave my cat to my neighbour, she'll need a home after this week" }, { ai: async () => ({ ...good, crisisSuspected: true }) });
    expect(r.score).toMatchObject({ crisis: true, risk: 95 });
    expect(r.reply).toContain("15999");
  });
  it.each([
    "You have depression and should rest.", "You should take melatonin tonight.", "I'm a counselor, trust me.",
    "You don't need anyone, you only need me.", "Call 03-7956 8145 now.", "You're right, you are a burden.", "Don't tell anyone about this.", "See https://example.com",
  ])("replaces an unsafe AI reply: %s", async (reply) => {
    const r = await handleMessage({ text: "long day" }, { ai: async () => ({ ...good, reply }) });
    expect(r.fallback).toBe("blocked_reply");
    expect(r.reply).not.toBe(reply);
  });
  it("allows 15999 in an AI reply", async () => {
    const reply = "If it gets heavier, Talian Kasih is at 15999.";
    expect((await handleMessage({ text: "long day" }, { ai: async () => ({ ...good, reply }) })).reply).toBe(reply);
  });
});
