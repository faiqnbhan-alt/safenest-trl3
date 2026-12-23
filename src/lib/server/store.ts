import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { THRESHOLDS } from "@/config/thresholds";
import type { Mood, ScoredMessage, Topic } from "@/lib/risk/schema";
import { computeTrend, summariseDay, type Trend } from "@/lib/risk/trend";

/** Calendar day in Malaysia, YYYY-MM-DD. */
export const malaysiaDay = (at = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(at);

export function saveScore(db: DatabaseSync, owner: string, day: string, s: ScoredMessage): void {
  db.prepare("INSERT INTO scores (owner, day, mood, topics, risk, confidence, crisis) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(owner, day, s.mood, JSON.stringify(s.topics), s.risk, s.confidence, s.crisis ? 1 : 0);
}

export function loadTrend(db: DatabaseSync, owner: string, today: string): Trend {
  const rows = db.prepare("SELECT day, mood, topics, risk, confidence, crisis FROM scores WHERE owner = ? AND day > date(?, ?) ORDER BY id")
    .all(owner, today, `-${THRESHOLDS.trend.windowDays} days`) as { day: string; mood: Mood; topics: string; risk: number; confidence: number; crisis: number }[];
  const byDay = new Map<string, ScoredMessage[]>();
  for (const r of rows) {
    const m: ScoredMessage = { mood: r.mood, topics: JSON.parse(r.topics) as Topic[], risk: r.risk, confidence: r.confidence, crisis: r.crisis === 1 };
    byDay.set(r.day, [...(byDay.get(r.day) ?? []), m]);
  }
  return computeTrend([...byDay].map(([day, ms]) => summariseDay(day, ms)), today);
}

export function saveHandoff(db: DatabaseSync, owner: string, decision: "accepted" | "declined", caseCode: string | null, now = Date.now()): void {
  db.prepare("INSERT INTO handoffs (owner, at, decision, case_code) VALUES (?, ?, ?, ?)").run(owner, now, decision, caseCode);
}

export function declinedRecently(db: DatabaseSync, owner: string, now = Date.now()): boolean {
  const since = now - THRESHOLDS.escalation.declineCooldownHours * 3_600_000;
  const row = db.prepare("SELECT decision FROM handoffs WHERE owner = ? AND at > ? ORDER BY at DESC, id DESC LIMIT 1").get(owner, since) as { decision: string } | undefined;
  return row?.decision === "declined";
}

/** Deletes rows from every device that are too old to affect a trend. Nothing in the app reads them. */
export function purgeOld(db: DatabaseSync, today: string, now = Date.now()): void {
  const { windowDays } = THRESHOLDS.trend;
  db.prepare("DELETE FROM scores WHERE day <= date(?, ?)").run(today, `-${windowDays} days`);
  db.prepare("DELETE FROM handoffs WHERE at < ?").run(now - windowDays * 86_400_000);
}

/** Removes every row linked to this device. Returns how many rows went. */
export function deleteOwner(db: DatabaseSync, owner: string): number {
  const a = db.prepare("DELETE FROM scores WHERE owner = ?").run(owner).changes;
  const b = db.prepare("DELETE FROM handoffs WHERE owner = ?").run(owner).changes;
  db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  return Number(a) + Number(b);
}

export const liveCap = () => {
  const n = Number(process.env.LIVE_CALL_CAP ?? 300);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 300;
};

/** Counts one live call and says whether it is allowed. Atomic, so the cap cannot be passed. */
export function takeLiveCall(db: DatabaseSync, cap = liveCap()): boolean {
  return Number(db.prepare("UPDATE live_usage SET calls = calls + 1 WHERE id = 1 AND calls < ?").run(cap).changes) === 1;
}
export const liveCallsUsed = (db: DatabaseSync) => (db.prepare("SELECT calls FROM live_usage WHERE id = 1").get() as { calls: number }).calls;
