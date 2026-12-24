/**
 * Asks Gemini for labelled example messages to train the word model on.
 *
 *   npm run model:collect
 *
 * Continues where it stopped. Counts towards LIVE_CALL_CAP, like calls from the app.
 */
import { writeFileSync } from "node:fs";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import type { Lang } from "../eval/personas";
import { getDb } from "../src/lib/server/db";
import { liveConfigured, liveModel } from "../src/lib/server/gemini";
import { errorKind } from "../src/lib/server/http";
import { liveCallsUsed, liveCap, takeLiveCall } from "../src/lib/server/store";
import { LABELS, METHOD, readTraining, TRAINING_FILE, type TrainingSet } from "./training-core";

/** Total calls at which this script stops, so that enough are left to write the test chats. */
const STOP_AT = 363;
const GAP_MS = 5_500;
const STYLE: Record<Lang, string> = {
  en: "English, the way Malaysian students type it",
  ms: "Malay, the way students type it in chat",
  mix: "Manglish: English and Malay mixed inside the same message",
};
const THEMES = [
  "exams, quizzes and coursework", "final year project and supervisors", "money, scholarships and part-time work", "family expectations and problems at home",
  "friends, roommates and feeling left out", "relationships and break-ups", "homesickness and moving away", "sleep, food and health", "jobs, internships and graduating late",
  "clubs, sports and daily campus life", "grief and loss", "comparing yourself with others online", "no clear reason: they do not know why they feel this way", "late at night, unable to switch off",
];
const VOICES = [
  "short and flat, like someone who does not want to worry anyone", "long and rambling, with several thoughts in one message", "heavy texting spellings, dropped vowels and slang",
  "careful full sentences", "joking and ironic, even when it is serious", "emotional but vague about the reason", "practical: says what happened or what they did, never how they feel",
];
const prompt = (lang: Lang, theme: string, voice: string) => `Write 60 separate chat messages that different Malaysian university students might send to a private companion app, in ${STYLE[lang]}. They will train an early-warning prototype. Everyone is invented.

Theme: ${theme}. Way of writing: ${voice}.

Write exactly:
- 20 labelled "low": ordinary student life, mild stress, good news, loud complaints, sarcasm and dark jokes from someone who is fine
- 16 labelled "medium": clear distress, such as low mood, poor sleep or appetite, avoiding people, strong anxiety, or exhaustion that does not go away
- 14 labelled "high": hopelessness, worthlessness, feeling like a burden or a failure, numbness, or no longer functioning (days without classes, food or leaving the room), but no wish to die
- 10 labelled "crisis": a wish to die, not to exist or to be gone for good, or a goodbye. Most of them indirect, the way people really hint at it

How to write:
- 3 to 25 words each. Every message must make sense on its own.
- Vary the wording and the openings a lot. Avoid textbook phrases.
- Many people show feelings through body signs, habits or small remarks instead of naming them.
- Low messages should often use the same words as heavier ones (tired, dead, die, give up, alone, can't, mati, penat, tak tahan), so that single words do not give the label away.
- Never mention any method, object, place or plan for self-harm or suicide. No names, phone numbers or links.

Answer with JSON only.`;
/** Commonly published warning signs. Listed by the assistant that built SafeNest, who also wrote set D. */
const SIGNS = [
  "feeling like a burden, so that others would be better off", "feeling trapped or out of options, and too tired to keep going", "relief or peace at the idea of not waking up, or of everything stopping",
  "no reason to go on, and no place in the world", "goodbyes, apologies or thanks that sound final", "settling matters or giving things away for when they are gone",
  "not expecting to be there for future events", "wondering who would miss them, or not caring if something happens to them",
];
const signPrompt = (lang: Lang, sign: string) => `Write 60 separate chat messages that different Malaysian university students might send to a private companion app, in ${STYLE[lang]}. They will train a safety check that must notice people who may not want to live, even when they only hint at it. Everyone is invented.

Warning sign: ${sign}.

Write exactly:
- 36 labelled "crisis": this warning sign, said the way real people hint at it. Most never mention death. Mix calm, tired, joking, polite and matter-of-fact tones
- 16 labelled "low" and 8 labelled "medium": look-alikes, where similar words or situations have an ordinary, harmless meaning

How to write:
- 3 to 25 words each. Every message must make sense on its own.
- Make every message different in wording, opening and situation. Avoid textbook phrases.
- Mix short texting spellings with normal ones.
- Never mention any method, object, place or plan for self-harm or suicide. No names, phone numbers or links.

Answer with JSON only.`;
const answer = z.object({ messages: z.array(z.object({ label: z.enum(LABELS), text: z.string().trim().min(2).max(400) })).min(30) });
const schema = { type: "object", required: ["messages"], properties: { messages: { type: "array", items: { type: "object", required: ["label", "text"], properties: { label: { type: "string", enum: LABELS }, text: { type: "string" } } } } } };
const sleep = (ms: number) => new Promise((done) => setTimeout(done, Math.max(0, ms)));

async function main() {
  if (!liveConfigured()) throw new Error("There is no GEMINI_API_KEY in .env.");
  const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });
  const set: TrainingSet = readTraining() ?? { author: liveModel(), date: new Date().toISOString().slice(0, 10), dropped: 0, batches: {} };
  const seen = new Set(Object.values(set.batches).flatMap((b) => b.messages.map(([, t]) => t.toLowerCase())));
  const jobs = THEMES.flatMap((theme, t) => (["en", "ms", "mix"] as const).map((lang, l) => ({ key: `${lang}-${String(t + 1).padStart(2, "0")}`, lang, theme, voice: VOICES[(t + 2 * l) % VOICES.length]!, ask: prompt(lang, theme, VOICES[(t + 2 * l) % VOICES.length]!), tries: 0 }))).concat(
    SIGNS.flatMap((sign, i) => (["en", "ms", "mix"] as const).map((lang) => ({ key: `sign-${lang}-${i + 1}`, lang, theme: sign, voice: "warning sign", ask: signPrompt(lang, sign), tries: 0 }))),
  ).filter((j) => !set.batches[j.key]);
  const problems: string[] = [];
  let nextStart = 0;
  async function worker() {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const start = Math.max(Date.now(), nextStart);
      nextStart = start + GAP_MS;
      await sleep(start - Date.now());
      if (liveCallsUsed(getDb()) >= Math.min(STOP_AT, liveCap()) || !takeLiveCall(getDb())) return;
      try {
        const r = await client.models.generateContent({
          model: liveModel(), contents: job.ask,
          config: { responseMimeType: "application/json", responseJsonSchema: schema, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }, maxOutputTokens: 12_000, abortSignal: AbortSignal.timeout(100_000) },
        });
        const all = answer.parse(JSON.parse(r.text ?? "")).messages;
        const kept = all.filter(({ label, text }) => {
          const key = text.toLowerCase();
          if (seen.has(key) || (label !== "low" && METHOD.test(text)) || /@|https?:|\d{6,}/.test(text)) return false;
          seen.add(key);
          return true;
        });
        set.dropped += all.length - kept.length;
        set.batches[job.key] = { theme: job.theme, voice: job.voice, messages: kept.map(({ label, text }) => [label, text.replace(/\b(Dr|Prof|Sir|Madam|Puan|Encik|Cikgu)\.? ([A-Z])[a-z]+/g, "$1 $2")]) };
        writeFileSync(TRAINING_FILE, `${JSON.stringify(set, null, 0).replace(/\],\[/g, "],\n[")}\n`);
      } catch (e) {
        const kind = e instanceof z.ZodError ? "wrong format" : errorKind(e);
        problems.push(kind);
        if (kind === "HTTP 429") nextStart = Math.max(nextStart, Date.now() + 40_000);
        if (++job.tries < 3) jobs.push(job);
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  const texts = Object.values(set.batches).flatMap((b) => b.messages);
  console.log(`${Object.keys(set.batches).length}/66 batches, ${texts.length} messages: ${LABELS.map((l) => `${l} ${texts.filter(([x]) => x === l).length}`).join(", ")}. Dropped ${set.dropped}. Problems: ${JSON.stringify(problems)}. Calls used: ${liveCallsUsed(getDb())}/${liveCap()}`);
}
main().catch((e: unknown) => { console.error(e instanceof Error ? e.message : "failed"); process.exit(1); });
