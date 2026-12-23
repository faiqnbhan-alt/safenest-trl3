/**
 * The message pipeline. Order matters:
 *   1. deterministic crisis detector (no network)
 *   2. AI, only if the detector stayed quiet, live mode is on and the user agreed
 *   3. rules, whenever step 2 is unavailable or returns anything unusable
 */
import { z } from "zod";
import { detectCrisis } from "@/lib/risk/crisis";
import { applyCrisisFloor } from "@/lib/risk/engine";
import { scoreSchema, type ScoredMessage } from "@/lib/risk/schema";
import { scoreWithRules } from "@/lib/risk/score-rules";
import { checkReply } from "./reply-guard";
import { ruleReply } from "./reply-rules";

export interface Turn { role: "user" | "companion"; text: string }
export interface AiInput { text: string; history: Turn[]; signal: AbortSignal }
export type AiCall = (input: AiInput) => Promise<unknown>;

export const aiResultSchema = z.object({
  ...scoreSchema.shape,
  crisisSuspected: z.boolean(),
  reply: z.string().trim().min(1).max(900),
});

/** Why the AI was not used. Contains no message text, so it is safe to log. */
export type FallbackReason = "timeout" | "error" | "invalid_output" | "blocked_reply";
export interface Handled {
  score: ScoredMessage;
  reply: string;
  source: "safety" | "live" | "rules";
  fallback?: FallbackReason;
}

const TIMEOUT = Symbol("timeout");

/** Rejects after `ms` even if the AI call ignores the abort signal. */
async function withTimeout(ai: AiCall, input: Omit<AiInput, "signal">, ms: number): Promise<unknown> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(TIMEOUT);
    }, ms);
  });
  try {
    return await Promise.race([ai({ ...input, signal: controller.signal }), limit]);
  } finally {
    clearTimeout(timer);
  }
}

export async function handleMessage(
  input: { text: string; history?: Turn[]; turn?: number },
  deps: { ai?: AiCall; timeoutMs?: number } = {},
): Promise<Handled> {
  const { text, history = [], turn = 0 } = input;
  const crisis = detectCrisis(text);
  const rules = applyCrisisFloor(scoreWithRules(text), crisis.fired);
  const byRules = (fallback?: FallbackReason): Handled => ({
    score: rules,
    reply: ruleReply(text, rules, { mention: crisis.mention, turn }),
    source: crisis.fired ? "safety" : "rules",
    ...(fallback ? { fallback } : {}),
  });

  if (crisis.fired || !deps.ai) return byRules();

  let raw: unknown;
  try {
    raw = await withTimeout(deps.ai, { text, history }, deps.timeoutMs ?? 15_000);
  } catch (e) {
    return byRules(e === TIMEOUT ? "timeout" : "error");
  }
  const parsed = aiResultSchema.safeParse(raw);
  if (!parsed.success) return byRules("invalid_output");

  const { reply, crisisSuspected, ...ai } = parsed.data;
  // The more worried of the two wins: the AI can raise a risk, but never lower one the rules found.
  const score = { ...ai, risk: Math.max(ai.risk, rules.risk) };
  if (crisisSuspected) {
    // The AI may add a crisis the phrase list missed. It can never remove one.
    const raised = applyCrisisFloor(score, true);
    return { score: raised, reply: ruleReply(text, raised, { turn }), source: "safety" };
  }
  if (crisis.mention) return { ...byRules(), score: { ...score, crisis: false }, source: "live" };
  if (!checkReply(reply).ok) return { ...byRules("blocked_reply"), score: { ...score, crisis: false } };
  return { score: { ...score, crisis: false }, reply, source: "live" };
}
