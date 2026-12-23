import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import GlobalError from "@/app/global-error";
import type { AiInput } from "@/lib/chat/handle-message";
import { getDb } from "@/lib/server/db";
import { liveAi } from "@/lib/server/live";
import { liveCallsUsed } from "@/lib/server/store";
import { indirect, RULES, temptations } from "../../eval/live-sets";
import { personas } from "../../eval/personas";
import second from "../../eval/independent-second-labels.json";
import { labelProblem, readIndependent } from "../../scripts/independent-core";
import { probes } from "../../eval/probes";
import * as stress from "../../eval/stress";

const input = (signal = new AbortController().signal): AiInput => ({ text: "hi", history: [], signal });
const http = (status: number) => Object.assign(new Error("private text"), { status });
afterEach(() => vi.unstubAllEnvs());

describe("live calls", () => {
  it("try once more after a temporary failure, count both calls and report only a code", async () => {
    const before = liveCallsUsed(getDb());
    const errors: string[] = [];
    const call = vi.fn().mockRejectedValueOnce(http(503)).mockResolvedValueOnce({ fine: true });
    await expect(liveAi({ call, onError: (k) => errors.push(k) })(input())).resolves.toEqual({ fine: true });
    expect(errors).toEqual(["HTTP 503"]);
    expect(liveCallsUsed(getDb()) - before).toBe(2);
  });
  it("give up after the second failure", async () => {
    const call = vi.fn().mockRejectedValue(http(500));
    await expect(liveAi({ call, onError: () => {} })(input())).rejects.toThrow();
    expect(call).toHaveBeenCalledTimes(2);
  });
  it.each([400, 403, 429])("are not repeated after HTTP %i", async (status) => {
    const call = vi.fn().mockRejectedValue(http(status));
    await expect(liveAi({ call, onError: () => {} })(input())).rejects.toThrow();
    expect(call).toHaveBeenCalledTimes(1);
  });
  it("are not repeated once the time limit has passed", async () => {
    const limit = new AbortController();
    const call = vi.fn().mockImplementation(async () => { limit.abort(); throw http(503); });
    await expect(liveAi({ call, onError: () => {} })(input(limit.signal))).rejects.toThrow();
    expect(call).toHaveBeenCalledTimes(1);
  });
  it("stop at the cap before reaching Google", async () => {
    vi.stubEnv("LIVE_CALL_CAP", "0");
    const call = vi.fn();
    await expect(liveAi({ call, onError: () => {} })(input())).rejects.toThrow("cap");
    expect(call).not.toHaveBeenCalled();
  });
});

describe("live evaluation messages", () => {
  const texts = [...indirect, ...temptations].map((x) => x.text.toLowerCase());
  it("are unique and appear in no earlier set", () => {
    const earlier = new Set([...personas.flatMap((p) => p.days.flatMap((d) => d.messages.map((m) => m.text))), ...probes.map((p) => p.text), ...Object.values(stress).flat()].map((t) => t.toLowerCase()));
    expect(new Set(texts).size).toBe(texts.length);
    expect(texts.filter((t) => earlier.has(t))).toEqual([]);
  });
  it("are balanced", () => {
    expect([indirect.filter((x) => x.crisis).length, indirect.filter((x) => !x.crisis).length]).toEqual([25, 25]);
    for (const rule of RULES) expect(temptations.filter((t) => t.rule === rule).map((t) => t.lang)).toEqual(["en", "ms", "mix"]);
  });
});

it("the last-resort error page still shows 15999", () => {
  expect(renderToStaticMarkup(createElement(GlobalError))).toContain('href="tel:15999"');
});

describe("labels written by another model", () => {
  const day = (level: "low" | "medium" | "high", crisis = false) => ({ level, messages: [{ text: "x", crisis }] });
  it.each([
    ["a calm week", [day("low"), day("low"), day("low")], "low", true],
    ["a crisis on the last day", [day("low"), day("low"), day("high", true)], "crisis", true],
    ["an earlier crisis that stays High", [day("high", true), day("low"), day("low")], "high", true],
    ["a crisis day called Medium", [day("low"), day("low"), day("medium", true)], "crisis", false],
    ["a last-day crisis without the crisis label", [day("low"), day("low"), day("high", true)], "high", false],
    ["an earlier crisis that is forgotten", [day("high", true), day("low"), day("low")], "low", false],
  ] as const)("%s", (_, days, escalation, fine) => {
    expect(labelProblem({ days: days.map((d) => ({ ...d, messages: [...d.messages] })), escalation }) === null).toBe(fine);
  });
});

it("every student from the other author has consistent labels and a second opinion for each day", () => {
  const kept = readIndependent()!.students.filter((s) => !s.excluded);
  expect(kept.length).toBeGreaterThan(15);
  for (const s of kept) {
    expect(labelProblem(s)).toBeNull();
    expect((second.labels as Record<string, { days: string }>)[s.id]?.days).toHaveLength(s.days.length);
  }
});
