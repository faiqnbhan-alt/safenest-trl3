/**
 * A small model that backs up the hand-written rules when a message uses wording they do not know.
 * It is a logistic regression: every known word, word pair or word part adds or removes points.
 * It runs offline in the browser and on the server, and always gives the same answer for the same message.
 *
 * Trained by scripts/train-model.ts on synthetic messages. STATUS: PENDING COUNSELOR REVIEW.
 */
import { THRESHOLDS } from "@/config/thresholds";
import trained from "@/config/word-model.json";
import { normalise } from "./normalise";

/** Points per feature for: at least Medium, at least High, possible crisis. Whole numbers, divided by `scale`. */
export interface WordModel { scale: number; bias: number[]; weights: Record<string, number[]> }
/** Probabilities from 0 to 1. */
export interface ModelScore { medium: number; high: number; crisis: number }

/** Drops vowels, so that "semalam" and "smlm", or "penat" and "pnt", look the same. */
const skeleton = (word: string) => word.replace(/(?!^)[aeiou]/g, "").replace(/(.)\1+/g, "$1");
const pairs = (xs: string[]) => xs.map((x, i) => `${xs[i - 1] ?? "^"} ${x}`);

/** What the model looks at: words, word pairs, words without vowels, and parts of words. */
export function featuresOf(text: string): Map<string, number> {
  const words = normalise(text).split(" ").filter((w) => w && w !== ",");
  const bones = words.map(skeleton);
  const parts = words.flatMap((w) => [3, 4].flatMap((n) => Array.from({ length: Math.max(0, w.length + 3 - n) }, (_, i) => `_${w}_`.slice(i, i + n))));
  const groups = [words.map((w) => `w:${w}`), pairs(words).map((p) => `p:${p}`), [...bones, ...pairs(bones)].map((b) => `s:${b}`), parts.map((c) => `c:${c}`)];
  const features = new Map<string, number>();
  for (const group of groups) {
    const unique = new Set(group);
    for (const f of unique) features.set(f, 1 / Math.sqrt(unique.size));
  }
  return features;
}

const probability = (z: number) => 1 / (1 + Math.exp(-z));

export function wordModelScore(text: string, model: WordModel = trained as unknown as WordModel): ModelScore {
  const z = [...model.bias];
  for (const [feature, value] of featuresOf(text)) {
    const points = model.weights[feature];
    if (points) for (let k = 0; k < 3; k++) z[k]! += points[k]! * value;
  }
  return { medium: probability(z[0]! / model.scale), high: probability(z[1]! / model.scale), crisis: probability(z[2]! / model.scale) };
}

/** Turns the probabilities into a risk from 0 to 92, on the same scale as the rules. */
export function modelRisk(p: ModelScore, t: { medium: number; high: number } = THRESHOLDS.wordModel): number {
  const { medium, high } = THRESHOLDS.level;
  const share = (value: number, from: number, to: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));
  if (p.high >= t.high) return Math.round(high + (92 - high) * share(p.high, t.high, 1));
  if (p.medium >= t.medium) return Math.round(medium + (high - 1 - medium) * share(p.medium, t.medium, 1));
  return Math.round((medium - 1) * share(p.medium, 0, t.medium));
}
