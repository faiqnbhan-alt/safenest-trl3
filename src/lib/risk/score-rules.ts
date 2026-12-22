import { DISTRESS, MILD, PROTECTIVE, SEVERE, TOPIC_WORDS, type Mood, type Signal, type Topic } from "@/config/lexicon";
import { JOKE_MARKERS, SERIOUS_MARKERS } from "@/config/crisis-phrases";
import { normalise } from "./normalise";
import type { Score } from "./schema";

const has = (text: string, words: readonly string[]) =>
  words.some((w) => (/\p{L}/u.test(w) ? new RegExp(`(?<!\\p{L})${w}(?:ha|he|wk)*(?!\\p{L})`, "u").test(text) : text.includes(w)));

const NEGATOR = /(?:^|\s)(?:not|no|tak|dont|didnt|isnt|wasnt|never|bukan|tak rasa|less)\s(?:so |too |that |really |very |feeling |rasa |berapa )?$/;

/** "a bit sad", "sunyi sikit": the feeling is there but mild. */
const SOFT_BEFORE = /(?:a bit|a little|slightly|kind of|kinda|abit)\s(?:\S+\s)?$/;
const SOFT_AFTER = /^\s(?:sikit|a bit|a little)(?!\p{L})/u;
const SOFTENED = 0.65;

/** Signals present in the text and not directly negated ("not sad", "tak sedih"). */
function matches(text: string, signals: Signal[]): Signal[] {
  return signals.flatMap((signal) => {
    const m = signal.pattern.exec(text);
    if (!m) return [];
    const ownNegation = /^(not|no|tak|dont|cant|didnt|havent|couldnt|wont|never|nobody|nothing)\b/.test(m[0]);
    const before = text.slice(0, m.index);
    if (!ownNegation && (NEGATOR.test(before) || /\s(?:not|never|isnt)\s/.test(m[0]))) return [];
    const soft = SOFT_BEFORE.test(before) || SOFT_AFTER.test(text.slice(m.index + m[0].length));
    return [soft ? { ...signal, weight: signal.weight * SOFTENED } : signal];
  });
}

/** Mock-mode scorer: transparent word lists, no network. Also the fallback for live mode. */
export function scoreWithRules(input: string): Score {
  const text = normalise(input);
  const severe = matches(text, SEVERE);
  const distress = matches(text, DISTRESS);
  const mild = matches(text, MILD);
  const good = matches(text, PROTECTIVE);
  const joking = has(text, JOKE_MARKERS) && !has(text, SERIOUS_MARKERS);

  const bad = [...severe, ...distress, ...mild].sort((a, b) => b.weight - a.weight);
  let risk = 8;
  if (bad.length) {
    const [top, ...rest] = bad;
    risk = top!.weight + rest.reduce((sum, s) => sum + s.weight * 0.12, 0);
  }
  const relief = Math.min(24, good.reduce((sum, s) => sum + s.weight, 0));
  if (severe.length) {
    // Comforting words must not hide a severe statement.
    risk = Math.max(risk - relief * 0.3, 55);
  } else {
    // Several everyday complaints together are still everyday stress.
    if (!distress.length) risk = Math.min(risk, 30);
    risk -= relief * (distress.length ? 0.45 : 1);
    if (joking) risk -= distress.length ? 12 : 10;
  }
  risk = Math.round(Math.min(92, Math.max(2, risk)));

  const mood: Mood = bad.length && (risk >= 25 || !good.length) ? bad[0]!.mood : (good[0]?.mood ?? "calm");
  const topics = new Set<Topic>();
  for (const s of bad) if (s.topic) topics.add(s.topic);
  for (const { topic, pattern } of TOPIC_WORDS) if (pattern.test(text)) topics.add(topic);

  const evidence = severe.length * 2 + distress.length * 2 + mild.length + good.length;
  const confidence = Math.min(0.9, 0.3 + evidence * 0.12);
  return { mood, topics: [...topics].slice(0, 3), risk, confidence: Math.round(confidence * 100) / 100 };
}
