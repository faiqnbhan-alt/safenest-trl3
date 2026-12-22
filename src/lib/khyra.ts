/** Khyra's week. The messages are scripted; every score, level, trend and reply comes from the real engine. */
import { ruleReply } from "@/lib/chat/reply-rules";
import { buildSummary, type HandoffSummary } from "@/lib/handoff";
import { scoreMessageOffline } from "@/lib/risk/engine";
import type { Escalation } from "@/lib/risk/schema";
import { computeTrend, escalationFor, summariseDay, type DaySummary, type Trend } from "@/lib/risk/trend";

export const KHYRA_MESSAGES = [
  "hi, first time try this. finals next week but okay je, baru siap study timetable",
  "penat sikit today, but went makan with my roommate so okay lah",
  "tak boleh tidur last night, asyik fikir pasal finals",
  "it's 2 AM and I'm still awake. so anxious, tak boleh fokus langsung",
  "malas nak jumpa kawan-kawan, no energy at all",
  "nangis tadi lepas study. rasa sunyi sangat",
  "I feel like such a failure. dah tiga hari tak pergi class, no point la",
];

export interface KhyraDay { number: number; message: string; reply: string; summary: DaySummary; trend: Trend; escalation: Escalation }

export function buildKhyraWeek(): { days: KhyraDay[]; handoff: HandoffSummary } {
  const summaries: DaySummary[] = [];
  const days = KHYRA_MESSAGES.map((message, i) => {
    const day = new Date(Date.UTC(2026, 0, 5 + i)).toISOString().slice(0, 10);
    const score = scoreMessageOffline(message);
    const summary = summariseDay(day, [score]);
    summaries.push(summary);
    const trend = computeTrend(summaries, day);
    return { number: i + 1, message, reply: ruleReply(message, score, { turn: i }), summary, trend, escalation: escalationFor(trend, day) };
  });
  return { days, handoff: buildSummary(days.at(-1)!.trend) };
}
