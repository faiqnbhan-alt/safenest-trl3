/**
 * Deterministic crisis detector. Pure code with no network, no AI and no storage.
 * It runs in the browser before a message is sent, and again on the server before any AI call.
 * When unsure, it fires: showing support to someone who is fine is a small cost.
 */
import {
  CRISIS_IDEAS, CRISIS_PHRASES, HARMLESS_USES, JOKE_MARKERS, SERIOUS_MARKERS, STORY_WORDS, TOPIC_WORDS,
  type CrisisCategory,
} from "@/config/crisis-phrases";
import { normalise } from "./normalise";

export interface CrisisResult {
  /** Show 15999 now. */
  fired: boolean;
  /** A crisis phrase was present but denied, joked about or quoted. Check in gently. */
  mention: boolean;
  categories: CrisisCategory[];
}

/** One small filler word is allowed between the fixed words of a phrase. */
const GAP = "(?: (?:la|lah|je|pun|dah|lagi|really|just|even))? ";

function compile(phrase: string): RegExp {
  const body = phrase
    .replace(/ _ /g, "\u0000") // up to four words of any kind, within one clause
    .replace(/ /g, GAP)
    .replace(/\u0000/g, "(?: [^\\s,]+){0,4} ");
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, "gu");
}

const COMPILED = CRISIS_PHRASES.map((p) => ({ ...p, re: compile(p.phrase) }));

/** Only these words may stand between a denial and the phrase it cancels. */
const DENIAL =
  /(?:^|\s)(?<!why )(?:never|not|tak pernah|tak|bukan|dont|didnt|wont|wouldnt|would never|no longer|tak akan)(?: (?:ever|really|actually|even|feeling|thinking|thought|think|going|planning|trying|about|of|to|pun|pernah|terfikir|fikir|akan|nak|rasa|untuk|been|be|want|wanting|having|thoughts|any))*\s$/;
/** "Never wanted to die this badly" is not a denial. */
const INTENSIFIED = /^\s(?:this|so|as|more|macam ni|seteruk|sebegini)\b/;
/** Phrases whose own negative word carries the meaning, so a denial check would be wrong. */
const isNegativePhrase = (match: string) => /^(tak|dont|not|no|cant|never|nothing|wont)\b/.test(match);

/** Phrases that can name a topic ("bunuh diri" in a class title) as well as a personal statement. */
const NAMES_A_TOPIC = /^(bunuh diri|suicidal|self harm|(commit|attempt)\S* suicide|(want|nak|think|thinking|thought|thoughts|fikir|rasa).* suicide)$/;
const SPEAKS_OF_SELF = /(?:^|\s)(i|im|me|myself|saya|aku|rasa)(?!\p{L})/u;
const SAYS_OWN_FEELING =
  /(?:^|\s)(im|i feel|i want|i wanted|i keep|i have|i think|i rasa|i nak|saya rasa|aku rasa|saya nak|aku nak|saya pun|aku pun|saya terfikir|aku terfikir|me too|same)(?!\p{L})/u;

/** Text inside quotation marks, and the message with those parts removed. */
function splitQuotes(raw: string): { quoted: string; outside: string } {
  const parts: string[] = [];
  const outside = raw.replace(/(^|[\s(])["'\u2018\u201c](.+?)["'\u2019\u201d](?=$|[\s,.!?)])/g, (_, lead: string, inner: string) => {
    parts.push(inner);
    return `${lead} `;
  });
  return { quoted: normalise(parts.join(" , ")), outside: normalise(outside) };
}

const hasAny = (text: string, words: readonly string[]) =>
  words.some((w) => (/\p{L}/u.test(w) ? new RegExp(`(?<!\\p{L})${w}(?:ha|he|wk|h)*(?!\\p{L})`, "u").test(text) : text.includes(w)));

export function detectCrisis(input: string): CrisisResult {
  let text = normalise(input);
  for (const re of HARMLESS_USES) text = text.replace(re, " ");
  text = text.replace(/\s+/g, " ").trim();

  const serious = hasAny(text, SERIOUS_MARKERS);
  const joking = !serious && hasAny(text, JOKE_MARKERS);
  const topic = hasAny(text, TOPIC_WORDS);
  const story = hasAny(text, STORY_WORDS);
  const { quoted, outside } = splitQuotes(input);

  const fired = new Set<CrisisCategory>();
  let mention = false;

  for (const { re, category, idiom } of COMPILED) {
    for (const m of text.matchAll(re)) {
      const before = text.slice(0, m.index);
      const after = text.slice(m.index + m[0].length);
      const denied = !isNegativePhrase(m[0]) && DENIAL.test(before) && !INTENSIFIED.test(after);
      // A line quoted from a film or song, or a story with no "I" in it.
      const fromStory = story && ((quoted.includes(m[0]) && !outside.includes(m[0])) || !SPEAKS_OF_SELF.test(text));
      // "Suicide awareness poster" and similar, unless the writer also talks about their own feelings.
      const asTopic = topic && NAMES_A_TOPIC.test(m[0]) && !SAYS_OWN_FEELING.test(text);
      const jokedAbout = Boolean(idiom) && joking;
      if (denied || fromStory || asTopic || jokedAbout) mention = true;
      else fired.add(category);
    }
  }
  // Second layer. Skipped when the first layer already explained the phrase as denied, joked about or quoted.
  if (!fired.size && !mention) {
    for (const clause of text.split(" , ")) {
      for (const { all, category } of CRISIS_IDEAS) {
        if (!all.every((re) => re.test(clause))) continue;
        if (joking || (story && !SAYS_OWN_FEELING.test(text)) || (topic && !SAYS_OWN_FEELING.test(text))) mention = true;
        else fired.add(category);
      }
    }
  }
  return { fired: fired.size > 0, mention: mention && fired.size === 0, categories: [...fired] };
}
