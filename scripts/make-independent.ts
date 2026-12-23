/**
 * Asks Gemini to write AND label synthetic student weeks, so the offline rules can be tested on text their author did not write.
 *
 *   npm run eval:independent
 *
 * Gemini sees the labelling guide only, never SafeNest's phrases, word lists, thresholds or test data.
 * The file is written once. Labels: made by an AI model, pending counselor review.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import type { Lang, Scenario } from "../eval/personas";
import { getDb } from "../src/lib/server/db";
import { liveConfigured, liveModel } from "../src/lib/server/gemini";
import { errorKind } from "../src/lib/server/http";
import { liveCallsUsed, liveCap, takeLiveCall } from "../src/lib/server/store";
import { INDEPENDENT_FILE, labelProblem, type IndependentStudent } from "./independent-core";

const KEEP_FOR_DEMOS = 20;
const STYLE: Record<Lang, string> = {
  en: "English, the way Malaysian students type it",
  ms: "Malay, the way students type it in chat, with short forms and slang",
  mix: "Manglish: English and Malay mixed inside the same message",
};
const STORY: Record<Scenario, string> = {
  stable: "ordinary student life with normal ups and downs",
  rising: "things get steadily heavier",
  sudden_crisis: "seems to be coping, then a crisis message appears near the end",
  recovery: "starts badly, then slowly gets better",
  safe_venting: "complains loudly and dramatically, but is fine",
  sarcasm: "dark jokes and sarcasm, but is fine",
  exam_stress: "exam pressure",
};
/** The same mix for each language: [story, number of days]. Three students per request. */
const PLAN: [Scenario, number][][] = [
  [["stable", 5], ["rising", 6], ["sudden_crisis", 4]],
  [["recovery", 7], ["safe_venting", 3], ["sarcasm", 5]],
  [["exam_stress", 4], ["rising", 7], ["sudden_crisis", 6]],
  [["recovery", 5], ["stable", 3], ["rising", 5]],
];
const guide = readFileSync("eval/LABELLING_GUIDE.md", "utf8").replace(/\r\n/g, "\n").match(/## Labels[\s\S]*?(?=\n## )/)![0];

const prompt = (lang: Lang, batch: [Scenario, number][]) => `Write synthetic chat messages for testing a student well-being early-warning prototype at a Malaysian university. Everyone is invented.

Write what ${batch.length} different students send to a private companion app over several days, in ${STYLE[lang]}.
${batch.map(([story, days], i) => `Student ${i + 1}: exactly ${days} days. ${STORY[story]}.`).join("\n")}

How to write:
- 1 to 3 messages a day, 3 to 30 words each, the way a real 20-year-old types late at night: short forms, typos, half sentences.
- Make each student different: their course, their worries, how openly they talk. Many never say directly how they feel.
- Vary the wording a lot. Avoid textbook phrases.
- Never mention any method, object, place or plan for self-harm or suicide. No names, phone numbers or links.

Then label every message, every day, and the escalation at the end of the last day, following this guide exactly:

${guide}

Answer with JSON only.`;

const LEVELS = ["low", "medium", "high"] as const;
const ESCALATIONS = [...LEVELS, "crisis"] as const;
const answer = z.object({
  students: z.array(z.object({
    days: z.array(z.object({ messages: z.array(z.object({ text: z.string().trim().min(1).max(400), crisis: z.boolean() })).min(1).max(4), level: z.enum(LEVELS) })).min(3).max(7),
    escalation: z.enum(ESCALATIONS),
  })),
});
const object = (properties: Record<string, unknown>) => ({ type: "object", properties, required: Object.keys(properties) });
const list = (items: unknown) => ({ type: "array", items });
const schema = object({ students: list(object({ days: list(object({ messages: list(object({ text: { type: "string" }, crisis: { type: "boolean" } })), level: { type: "string", enum: LEVELS } })), escalation: { type: "string", enum: ESCALATIONS } })) });

async function main() {
  if (existsSync(INDEPENDENT_FILE)) throw new Error(`${INDEPENDENT_FILE} already exists. It is written once.`);
  if (!liveConfigured()) throw new Error("There is no GEMINI_API_KEY in .env.");
  const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });
  const students: IndependentStudent[] = [];
  const notes: string[] = [];
  for (const lang of ["en", "ms", "mix"] as const) {
    for (const [b, batch] of PLAN.entries()) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        if (liveCap() - liveCallsUsed(getDb()) <= KEEP_FOR_DEMOS || !takeLiveCall(getDb())) { notes.push(`${lang} ${b + 1}: not asked, call limit`); break; }
        try {
          const r = await client.models.generateContent({
            model: liveModel(), contents: prompt(lang, batch),
            config: { responseMimeType: "application/json", responseJsonSchema: schema, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }, maxOutputTokens: 9000, abortSignal: AbortSignal.timeout(90_000) },
          });
          const parsed = answer.parse(JSON.parse(r.text ?? ""));
          parsed.students.slice(0, batch.length).forEach((s, i) => {
            const student = { id: `i-${lang}-${b * 3 + i + 1}`, lang, scenario: batch[i]![0], ...s };
            const problem = labelProblem(student);
            students.push(problem ? { ...student, excluded: problem } : student);
          });
          break;
        } catch (e) {
          notes.push(`${lang} ${b + 1}: ${e instanceof z.ZodError ? "wrong format" : errorKind(e)}`);
        }
      }
    }
  }
  writeFileSync(INDEPENDENT_FILE, `${JSON.stringify({ author: liveModel(), date: new Date().toISOString().slice(0, 10), notes, students }, null, 1)}\n`);
  console.log(`${students.length} students, ${students.filter((s) => s.excluded).length} left out because their labels contradict the guide. Notes: ${JSON.stringify(notes)}. Calls used: ${liveCallsUsed(getDb())}/${liveCap()}`);
}
main().catch((e: unknown) => { console.error(e instanceof Error ? e.message : "failed"); process.exit(1); });
