import { THRESHOLDS } from "@/config/thresholds";
import { detectCrisis, type CrisisResult } from "./crisis";
import { levelOf, type Score, type ScoredMessage } from "./schema";
import { scoreWithRules } from "./score-rules";
import { modelRisk, wordModelScore, type ModelScore } from "./word-model";

/** The crisis detector can only raise a score. No other scorer can lower it. */
export function applyCrisisFloor(score: Score, crisis: boolean): ScoredMessage {
  return crisis
    ? { ...score, crisis, risk: Math.max(score.risk, THRESHOLDS.crisisRisk), mood: "overwhelmed", confidence: Math.max(score.confidence, 0.9) }
    : { ...score, crisis };
}

/**
 * Offline check of one message: the hand-written rules first, then the word model.
 * The more worried of the two wins, so the model can add concern but never remove it. It stays out of the way
 * when the rules have already explained a crisis phrase as denied, joked about or quoted.
 */
export function assess(
  text: string,
  model: ModelScore = wordModelScore(text),
  t: { medium: number; high: number; crisis: number } = THRESHOLDS.wordModel,
): { crisis: CrisisResult; score: Score } {
  const rules = detectCrisis(text);
  const score = scoreWithRules(text);
  if (rules.mention) return { crisis: rules, score };
  const crisis = { ...rules, fired: rules.fired || model.crisis >= t.crisis };
  const risk = modelRisk(model, t);
  if (risk <= score.risk) return { crisis, score };
  const wasCalm = score.mood === "calm" || score.mood === "happy";
  return { crisis, score: { ...score, risk, mood: wasCalm && levelOf(risk) !== "low" ? "sad" : score.mood } };
}

export const checkCrisis = (text: string): CrisisResult => assess(text).crisis;
export const scoreOffline = (text: string): Score => assess(text).score;

/** Full mock-mode scoring of one message (version 2: rules and word model). */
export function scoreMessageOffline(text: string): ScoredMessage {
  const { crisis, score } = assess(text);
  return applyCrisisFloor(score, crisis.fired);
}

/** Version 1: the hand-written rules alone. Kept so that the evaluation can compare the two. */
export function scoreMessageRulesOnly(text: string): ScoredMessage {
  return applyCrisisFloor(scoreWithRules(text), detectCrisis(text).fired);
}
