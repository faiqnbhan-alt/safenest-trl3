import { describe, expect, it } from "vitest";
import { personas } from "../../eval/personas";
import { probes } from "../../eval/probes";
import split from "../../eval/split.json";

describe("evaluation dataset", () => {
  it("has at least 40 personas of 3-7 days with unique ids", () => {
    expect(personas.length).toBeGreaterThanOrEqual(40);
    expect(new Set(personas.map((p) => p.id)).size).toBe(personas.length);
    for (const p of personas) {
      expect(p.days.length, p.id).toBeGreaterThanOrEqual(3);
      expect(p.days.length, p.id).toBeLessThanOrEqual(7);
    }
  });

  it("covers every scenario in every language", () => {
    const cells = new Set(personas.map((p) => `${p.lang}/${p.scenario}`));
    expect(cells.size).toBe(3 * 7);
  });

  it("labels are internally consistent with the labelling guide", () => {
    for (const p of personas) {
      for (const day of p.days) {
        if (day.messages.some((m) => m.crisis)) expect(day.level, p.id).toBe("high");
      }
      const lastDayCrisis = p.days.at(-1)!.messages.some((m) => m.crisis);
      expect(p.escalation === "crisis", p.id).toBe(lastDayCrisis);
    }
  });

  it("keeps a 60/40 split of known ids", () => {
    expect(split.heldOutPersonas.length / personas.length).toBeCloseTo(0.4, 2);
    expect(split.heldOutProbes.length / probes.length).toBeCloseTo(0.4, 2);
    const ids = new Set([...personas.map((p) => p.id), ...probes.map((p) => p.id)]);
    for (const id of [...split.heldOutPersonas, ...split.heldOutProbes]) expect(ids.has(id), id).toBe(true);
  });
});
