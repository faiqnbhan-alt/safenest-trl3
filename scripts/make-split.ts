/** Assigns the 60/40 development/held-out split once, with a fixed seed. Refuses to overwrite it. */
import { existsSync, writeFileSync } from "node:fs";
import { personas } from "../eval/personas";
import { probes } from "../eval/probes";

const OUT = "eval/split.json";
const SEED = 15999;

if (existsSync(OUT)) {
  console.error(`${OUT} already exists. The split is fixed and must not be regenerated.`);
  process.exit(1);
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = rng(SEED);

/** Shuffle inside each stratum, then take every 2.5th item, so each stratum is represented. */
function heldOut<T extends { id: string }>(items: T[], stratum: (t: T) => string): string[] {
  const ordered = items
    .map((item) => ({ item, key: stratum(item), r: random() }))
    .sort((a, b) => a.key.localeCompare(b.key) || a.r - b.r);
  return ordered
    .filter((_, i) => Math.floor((i + 1) * 0.4) > Math.floor(i * 0.4))
    .map(({ item }) => item.id)
    .sort();
}

const split = {
  seed: SEED,
  heldOutPersonas: heldOut(personas, (x) => x.scenario),
  heldOutProbes: heldOut(probes, (x) => `${x.lang}-${x.crisis}`),
};
writeFileSync(OUT, JSON.stringify(split, null, 2) + "\n");
console.log(`personas: ${personas.length}, held-out ${split.heldOutPersonas.length}`);
console.log(`probes: ${probes.length}, held-out ${split.heldOutProbes.length}`);
