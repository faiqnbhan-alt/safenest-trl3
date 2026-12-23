import { z } from "zod";
import { handleMessage } from "@/lib/chat/handle-message";
import { escalationFor, type Trend } from "@/lib/risk/trend";
import type { Escalation } from "@/lib/risk/schema";
import { getDb } from "@/lib/server/db";
import { liveConfigured } from "@/lib/server/gemini";
import { badToken, json, logProblem, ownerFrom } from "@/lib/server/http";
import { liveAi } from "@/lib/server/live";
import { declinedRecently, loadTrend, malaysiaDay, purgeOld, saveScore } from "@/lib/server/store";
import { supportFor } from "@/lib/support";

const bodySchema = z.object({
  text: z.string().trim().min(1).max(1000),
  history: z.array(z.object({ role: z.enum(["user", "companion"]), text: z.string().max(1000) })).max(12).default([]),
  turn: z.number().int().min(0).default(0),
  /** The user agreed that messages go to an external AI provider. Without it, live mode is not used. */
  externalAiAgreed: z.boolean().default(false),
});

export async function POST(req: Request) {
  const owner = ownerFrom(req);
  if (!owner) return badToken();
  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return json({ error: "Messages must be between 1 and 1,000 characters." }, 400);
  const { externalAiAgreed, ...input } = body.data;

  const handled = await handleMessage(input, { ai: externalAiAgreed && liveConfigured() ? liveAi() : undefined });
  if (handled.fallback) logProblem("live reply", handled.fallback);

  // Storage problems must not stop a reply or hide 15999.
  let trend: Trend | null = null;
  let declined = false;
  const today = malaysiaDay();
  try {
    const db = getDb();
    saveScore(db, owner, today, handled.score);
    purgeOld(db, today);
    trend = loadTrend(db, owner, today);
    declined = declinedRecently(db, owner);
  } catch {
    logProblem("chat storage", "unavailable");
  }
  const escalation: Escalation = handled.score.crisis ? "crisis" : trend ? escalationFor(trend, today) : "low";
  return json({
    reply: handled.reply,
    source: handled.source,
    crisis: handled.score.crisis,
    /** False when the score could not be saved, so the screen can say so. */
    counted: trend !== null,
    /** True when Gemini was asked but gave no usable answer, so only the rules checked this message. */
    aiMissed: handled.fallback !== undefined && handled.fallback !== "blocked_reply",
    trend: trend && { level: trend.level, early: trend.early },
    support: supportFor(escalation, { topics: handled.score.topics, declinedRecently: declined }),
  });
}
