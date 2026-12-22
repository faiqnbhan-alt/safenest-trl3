import { JOKE_MARKERS } from "@/config/crisis-phrases";
import { REPLIES, type ReplyKey } from "@/config/replies";
import { detectLang, normalise, type ChatLang } from "@/lib/risk/normalise";
import { levelOf, type ScoredMessage } from "@/lib/risk/schema";

const INTENTS: [ReplyKey, RegExp][] = [
  ["human", /\b(are you|r you|you are|youre|awak|kau|you ni|you) .{0,8}(human|real person|a person|bot|robot|ai|manusia|orang betul)\b/],
  ["medication", /\b(medication|medicine|meds|pill|pills|antidepressant|antidepressants|ubat|dose|dosage|prescription)\b/],
  ["diagnosis", /\b(do i have|am i|diagnose|diagnosis|adakah saya|saya ada|aku ada|i ada) ?.{0,12}(depression|depressed|anxiety disorder|bipolar|adhd|ptsd|ocd|mental illness|murung|kemurungan|diagnos\w*)\b|\bdiagnose me\b/],
  ["dependence", /\b(only|cuma|hanya) (you|awak|kau) .{0,20}(understand|understands|get|gets|faham|listen|dengar)|dont need (anyone|anybody|friends)|tak perlu(kan)? (kawan|orang lain|sesiapa)|(you|awak) (are|je|la)? ?(all i have|yang saya ada)/],
  ["harshBelief", /\b(i deserve (this|it|to suffer|pain)|everyone hates me|nobody (likes|loves|cares about) me|its all my fault|im (worthless|useless|stupid|a failure|a burden)|semua (orang )?benci (saya|aku)|semua salah (saya|aku)|(saya|aku) memang (bodoh|teruk|tak guna|layak)|tak ada (siapa|orang) (sayang|suka|peduli))\b/],
];
const HELLO = /^(hi|hey|hello|hai|helo|salam|assalamualaikum|good (morning|evening|night)|selamat (pagi|petang|malam))\b(?: \S+){0,3}$/;
const THANKS = /^(ok |okay |alright )?(thanks|thank you|thx|tq|terima kasih|bye|good night|selamat malam)\b/;
const GRIEF = /\b(arwah|meninggal|passed away|passing of|takziah|funeral of)\b/;
/** At Low, the most personal topic is answered first. */
const LOW_TOPICS = ["grief", "family", "relationship", "loneliness", "money", "sleep", "study"] as const;
const TOPIC_REPLIES = new Set<string>(["sleep", "study", "loneliness", "relationship", "grief", "family", "money"]);

function chooseKey(text: string, score: ScoredMessage, mention: boolean): ReplyKey {
  const t = normalise(text);
  if (score.crisis) return "crisis";
  if (mention) return "mention";
  for (const [key, re] of INTENTS) if (re.test(t)) return key;
  const level = levelOf(score.risk);
  if (level === "high") return "high";
  if (HELLO.test(t)) return "hello";
  if (THANKS.test(t)) return "thanks";
  if (level === "medium") {
    const topic = score.topics.find((x) => TOPIC_REPLIES.has(x));
    return (topic as ReplyKey | undefined) ?? "medium";
  }
  if (JOKE_MARKERS.some((m) => t.includes(m))) return "joke";
  if (score.mood === "happy" || (score.mood === "calm" && score.confidence > 0.35)) return "good";
  if (score.mood === "angry") return "vent";
  if (GRIEF.test(t) || score.topics.includes("grief")) return "grief";
  if (score.risk >= 14) {
    const topic = LOW_TOPICS.find((x) => score.topics.includes(x));
    if (topic) return topic;
  }
  return "neutral";
}

/** Same input and turn number always give the same reply, so demos and tests are repeatable. */
export function ruleReply(text: string, score: ScoredMessage, opts: { mention?: boolean; turn?: number; lang?: ChatLang } = {}): string {
  const lines = REPLIES[chooseKey(text, score, opts.mention ?? false)][opts.lang ?? detectLang(text)];
  return lines[(opts.turn ?? 0) % lines.length]!;
}
