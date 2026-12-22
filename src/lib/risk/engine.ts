import { THRESHOLDS } from "@/config/thresholds";
import { detectCrisis } from "./crisis";
import type { Score, ScoredMessage } from "./schema";
import { scoreWithRules } from "./score-rules";

/** The crisis detector can only raise a score. No other scorer can lower it. */
export function applyCrisisFloor(score: Score, crisis: boolean): ScoredMessage {
  return crisis
    ? { ...score, crisis, risk: Math.max(score.risk, THRESHOLDS.crisisRisk), mood: "overwhelmed", confidence: Math.max(score.confidence, 0.9) }
    : { ...score, crisis };
}

/** Full mock-mode scoring of one message: detector first, then the rules. */
export function scoreMessageOffline(text: string): ScoredMessage {
  return applyCrisisFloor(scoreWithRules(text), detectCrisis(text).fired);
}
