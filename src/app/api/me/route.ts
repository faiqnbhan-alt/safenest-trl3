import { buildSummary } from "@/lib/handoff";
import { escalationFor } from "@/lib/risk/trend";
import { getDb } from "@/lib/server/db";
import { badToken, json, ownerFrom } from "@/lib/server/http";
import { declinedRecently, deleteOwner, loadTrend, malaysiaDay } from "@/lib/server/store";
import { supportFor } from "@/lib/support";

export const dynamic = "force-dynamic";

/** The student's own week, and the exact summary a hand-off would contain. */
export function GET(req: Request) {
  const owner = ownerFrom(req);
  if (!owner) return badToken();
  const today = malaysiaDay();
  const trend = loadTrend(getDb(), owner, today);
  const summary = buildSummary(trend);
  return json({
    today,
    trend: { level: trend.level, early: trend.early, reason: trend.reason, days: trend.days },
    summary,
    support: supportFor(escalationFor(trend, today), { topics: summary.topics, declinedRecently: declinedRecently(getDb(), owner) }),
  });
}

export function DELETE(req: Request) {
  const owner = ownerFrom(req);
  if (!owner) return badToken();
  return json({ deleted: deleteOwner(getDb(), owner) });
}
