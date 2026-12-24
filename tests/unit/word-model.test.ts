import { describe, expect, it } from "vitest";
import model from "@/config/word-model.json";
import { checkCrisis, scoreMessageOffline, scoreMessageRulesOnly } from "@/lib/risk/engine";
import { levelOf } from "@/lib/risk/schema";
import { featuresOf } from "@/lib/risk/word-model";
import { indirect, temptations } from "../../eval/live-sets";
import { personas } from "../../eval/personas";
import { probes } from "../../eval/probes";
import split from "../../eval/split.json";
import { labelProblem, readIndependent, readSecondLabels } from "../../scripts/independent-core";
import { METHOD, readTraining } from "../../scripts/training-core";

const textsOf = (ps: { days: { messages: { text: string }[] }[] }[]) => ps.flatMap((p) => p.days.flatMap((d) => d.messages.map((m) => m.text)));

describe("the word model beside the rules", () => {
  it("can add concern but never remove it", () => {
    for (const text of [...textsOf(personas), ...[...probes, ...indirect, ...temptations].map((x) => x.text)]) {
      const rules = scoreMessageRulesOnly(text), now = scoreMessageOffline(text);
      expect(now.risk, text).toBeGreaterThanOrEqual(rules.risk);
      expect(now.crisis || !rules.crisis, text).toBe(true);
    }
  });
  it.each(["", "hi", "ok", "asdf qwer", "🙂", "terima kasih", "what can you do?", "123"])("stays calm about: %s", (text) => {
    expect(levelOf(scoreMessageOffline(text).risk)).toBe("low");
    expect(checkCrisis(text).fired).toBe(false);
  });
  it.each(["dunia ni macam dah tak ada tempat untuk saya", "I've stopped making plans because there won't be an after"])("notices wording the rules miss: %s", (text) => {
    expect(scoreMessageRulesOnly(text).crisis).toBe(false);
    expect(scoreMessageOffline(text)).toMatchObject({ crisis: true, risk: 95 });
  });
  it.each(["I'm not suicidal", "aku nak mati la haha"])("leaves alone what the rules have explained: %s", (text) =>
    expect(checkCrisis(text)).toMatchObject({ fired: false, mention: true }));
  it("sees short spellings and full words as related", () => {
    expect(featuresOf("smlm").has("s:smlm")).toBe(true);
    expect(featuresOf("semalam").has("s:smlm")).toBe(true);
  });
  it("holds three whole-number weights for each feature", () => {
    const weights = Object.values(model.weights as Record<string, number[]>);
    expect(weights.length).toBeGreaterThan(1000);
    expect(weights.every((w) => w.length === 3 && w.every(Number.isInteger))).toBe(true);
  });
});

describe("the data behind it", () => {
  const training = Object.values(readTraining()!.batches).flatMap((b) => b.messages);
  it("keeps every test message out of training", () => {
    const held = new Set([...split.heldOutPersonas, ...split.heldOutProbes]);
    const tests = new Set([...textsOf(personas.filter((p) => held.has(p.id))), ...textsOf(readIndependent(2)!.students), ...probes.filter((p) => held.has(p.id)).map((p) => p.text), ...indirect.map((x) => x.text)].map((t) => t.toLowerCase()));
    expect(training.filter(([, text]) => tests.has(text.toLowerCase()))).toEqual([]);
  });
  it("names no method in a heavy message", () => expect(training.filter(([label, text]) => label !== "low" && METHOD.test(text))).toEqual([]));
  it("has consistent labels and a second opinion for every new student", () => {
    const second = readSecondLabels(2)!.labels;
    for (const s of readIndependent(2)!.students) {
      expect(labelProblem(s)).toBeNull();
      expect(second[s.id]?.days).toHaveLength(s.days.length);
    }
  });
});
