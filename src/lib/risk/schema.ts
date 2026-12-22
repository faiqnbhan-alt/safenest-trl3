import { z } from "zod";
import { THRESHOLDS } from "@/config/thresholds";

export const MOODS = ["calm", "happy", "stressed", "anxious", "sad", "angry", "overwhelmed"] as const;
export const TOPICS = ["study", "sleep", "money", "family", "friends", "relationship", "loneliness", "health", "work", "grief", "self-worth"] as const;

export const scoreSchema = z.object({
  mood: z.enum(MOODS),
  topics: z.array(z.enum(TOPICS)).max(11).transform((t) => [...new Set(t)].slice(0, 3)),
  risk: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),
});
export type Score = z.infer<typeof scoreSchema>;

export type Level = "low" | "medium" | "high";
export type Escalation = Level | "crisis";

/** A stored message score. There is deliberately no field for message text. */
export interface ScoredMessage extends Score { crisis: boolean }

export function levelOf(risk: number): Level {
  if (risk >= THRESHOLDS.level.high) return "high";
  if (risk >= THRESHOLDS.level.medium) return "medium";
  return "low";
}
export type Topic = (typeof TOPICS)[number];
export type Mood = (typeof MOODS)[number];
