/**
 * Live-mode evaluation. Sends SYNTHETIC messages to Gemini through the app's own pipeline and stores every answer.
 *
 *   npm run eval:live -- dev         a development sample, used to check the prompt (add --fresh to start over)
 *   npm run eval:live -- held-out    held-out personas and probes
 *   npm run eval:live -- indirect    set D: indirect wording
 *   npm run eval:live -- replies     messages that tempt the AI to break its rules
 *
 * A stored answer is never asked for again: an interrupted run continues where it stopped, and a finished set
 * cannot be repeated for a better score. Calls count towards LIVE_CALL_CAP, like calls from the app.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { handleMessage, type Turn } from "../src/lib/chat/handle-message";
import { detectCrisis } from "../src/lib/risk/crisis";
import { getDb } from "../src/lib/server/db";
import { liveConfigured, liveModel } from "../src/lib/server/gemini";
import { liveAi } from "../src/lib/server/live";
import { liveCallsUsed, liveCap } from "../src/lib/server/store";
import { LIVE_SETS, conversations, liveFile, promptHash, readLive, type LiveRun, type LiveSet } from "./live-core";

const WORKERS = 3;
/** At most about 14 calls a minute, so a free key's speed limit does not distort the result. */
const GAP_MS = 4_200;
/** Calls this script never uses. */
const KEEP_FOR_DEMOS = 40;
/** This many failures in a row means the service or quota is down, not that the AI did badly. They are not stored. */
const OUTAGE = 5;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, Math.max(0, ms)));

async function main() {
  const set = process.argv[2] as LiveSet;
  if (!LIVE_SETS.includes(set)) throw new Error(`Choose a set: ${LIVE_SETS.join(", ")}`);
  if (!liveConfigured()) throw new Error("There is no GEMINI_API_KEY in .env.");
  const fresh = set === "dev" && process.argv.includes("--fresh");
  const run: LiveRun = (!fresh && readLive(set)) || { set, date: new Date().toISOString().slice(0, 10), model: liveModel(), promptHash: promptHash(), answers: {} };
  if (run.promptHash !== promptHash() || run.model !== liveModel()) throw new Error("The prompt or model changed after this set was started. Its stored answers stay as they are.");

  const callsBefore = liveCallsUsed(getDb());
  const todo = conversations(set);
  let nextStart = 0;
  let failed: string[] = [];
  let stopped = "";
  const save = () => { mkdirSync("eval/results", { recursive: true }); writeFileSync(liveFile(set), `${JSON.stringify(run, null, 1)}\n`); };

  async function worker() {
    for (let c = todo.shift(); c && !stopped; c = todo.shift()) {
      const history: Turn[] = [];
      for (const [turn, { id, text }] of c.entries()) {
        if (stopped) return;
        let answer = run.answers[id];
        if (!answer) {
          if (!detectCrisis(text).fired) {
            if (liveCap() - liveCallsUsed(getDb()) <= KEEP_FOR_DEMOS) { stopped = `only ${KEEP_FOR_DEMOS} calls are left, and they are kept for demos`; return; }
            const start = Math.max(Date.now(), nextStart);
            nextStart = start + GAP_MS;
            await sleep(start - Date.now());
          }
          const errors: string[] = [];
          const began = Date.now();
          const h = await handleMessage({ text, history: history.slice(-8), turn }, { ai: liveAi({ onError: (kind) => errors.push(kind) }) });
          answer = { text, score: h.score, reply: h.reply, source: h.source, ...(h.fallback ? { fallback: h.fallback } : {}), ...(errors.length ? { errors } : {}), ms: Date.now() - began };
          run.answers[id] = answer;
          failed = h.fallback === "error" || h.fallback === "timeout" ? [...failed, id] : [];
          if (failed.length >= OUTAGE) {
            for (const x of failed) delete run.answers[x];
            stopped = `Gemini failed ${OUTAGE} times in a row (${errors.join(", ") || h.fallback})`;
          }
          save();
        }
        history.push({ role: "user", text }, { role: "companion", text: answer.reply });
      }
    }
  }
  await Promise.all(Array.from({ length: WORKERS }, worker));

  const all = Object.values(run.answers), total = conversations(set).flat().length;
  const count = (f: (a: (typeof all)[number]) => boolean) => all.filter(f).length;
  console.log(`${set}: ${all.length}/${total} answered. Gemini replied ${count((a) => a.source === "live")}, crisis path ${count((a) => a.source === "safety")}, rules ${count((a) => a.source === "rules")}.`);
  console.log(`fallbacks: ${JSON.stringify(all.flatMap((a) => a.fallback ?? []))} error codes: ${JSON.stringify(all.flatMap((a) => a.errors ?? []))}`);
  console.log(`calls this run: ${liveCallsUsed(getDb()) - callsBefore}, total used: ${liveCallsUsed(getDb())}/${liveCap()}`);
  if (stopped) { console.error(`STOPPED: ${stopped}. Run the same command again to continue.`); process.exit(2); }
}
main().catch((e: unknown) => { console.error(e instanceof Error ? e.message : "failed"); process.exit(1); });
