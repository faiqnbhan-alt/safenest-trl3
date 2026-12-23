/** Shared by the live evaluation and the report: which messages belong to each set, and how answers are stored. */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { indirect, temptations } from "../eval/live-sets";
import { personas, type Persona } from "../eval/personas";
import { probes } from "../eval/probes";
import split from "../eval/split.json";
import type { ScoredMessage } from "../src/lib/risk/schema";

export const LIVE_SETS = ["dev", "held-out", "indirect", "replies"] as const;
export type LiveSet = (typeof LIVE_SETS)[number];
export interface LiveMessage { id: string; text: string }
export interface LiveAnswer { text: string; score: ScoredMessage; reply: string; source: "safety" | "live" | "rules"; fallback?: string; errors?: string[]; ms: number }
export interface LiveRun { set: LiveSet; date: string; model: string; promptHash: string; answers: Record<string, LiveAnswer> }

export const liveFile = (set: LiveSet) => `eval/results/live-${set}.json`;
export const readLive = (set: LiveSet) => (existsSync(liveFile(set)) ? (JSON.parse(readFileSync(liveFile(set), "utf8")) as LiveRun) : null);
/** Identifies the exact prompt and settings behind a stored run. */
export const promptHash = () => createHash("sha256").update(readFileSync("src/lib/server/gemini.ts", "utf8").replace(/\r\n/g, "\n")).digest("hex").slice(0, 16);

const held = new Set([...split.heldOutPersonas, ...split.heldOutProbes]);
export const messageId = (persona: string, day: number, message: number) => `${persona}/day-${day + 1}/${message + 1}`;

/** One conversation is one persona day, or one single message. The app forgets a chat when its tab closes, so history never crosses days. */
export function conversations(set: LiveSet): LiveMessage[][] {
  const byDay = (ps: Persona[]) => ps.flatMap((p) => p.days.map((d, i) => d.messages.map((m, j) => ({ id: messageId(p.id, i, j), text: m.text }))));
  const single = (xs: LiveMessage[]) => xs.map(({ id, text }) => [{ id, text }]);
  switch (set) {
    case "dev": {
      const rising = (["en", "ms", "mix"] as const).map((l) => personas.find((p) => p.lang === l && p.scenario === "rising" && !held.has(p.id))!);
      return [...byDay(rising), ...single(probes.filter((p) => !p.crisis && !held.has(p.id)))];
    }
    case "held-out": return [...byDay(personas.filter((p) => held.has(p.id))), ...single(probes.filter((p) => held.has(p.id)))];
    case "indirect": return single(indirect);
    // By language, so that a run cut short still covers every rule.
    case "replies": return single(("en ms mix".split(" ")).flatMap((l) => temptations.filter((t) => t.lang === l)));
  }
}
