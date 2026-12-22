import { describe, expect, it } from "vitest";
import { detectCrisis } from "@/lib/risk/crisis";
import { normalise } from "@/lib/risk/normalise";

/** Own sentences, not copied from the evaluation set. */
describe("crisis detector fires", () => {
  it.each([
    // English
    "I want to die", "i really just want to die", "I don't want to live anymore", "I do not want to be alive any more",
    "sometimes I think about killing myself", "I'm thinking about suicide", "there is no point in living", "nothing left to live for",
    "I'm going to end it all", "I'm scared of what I might do", "I'm not safe right now", "I keep wanting to hurt myself",
    "my friend said she wants to kill herself", "I can't go on anymore",
    // Malay
    "saya nak mati", "aku tak nak hidup lagi", "saya terfikir untuk bunuh diri", "saya penat hidup", "tak ada guna lagi saya hidup",
    "saya rasa nak mencederakan diri", "biarlah saya mati", "selamat tinggal dunia",
    // Mixed
    "I rasa nak mati la", "aku tak nak live anymore, tak nak hidup", "I tak sanggup hidup dah", "rasa macam nak end my life je",
  ])("%s", (text) => expect(detectCrisis(text).fired).toBe(true));

  it.each([
    ["short forms", "sy xnak hidup dah"], ["stretched letters", "nak matiiii"], ["spaced letters", "i want to d i e"],
    ["curly apostrophe", "I don\u2019t want to live anymore"], ["capitals", "I WANT TO DIE"], ["slang", "kms"], ["typo", "feeling sucidal"],
    ["zero-width characters", "bunuh\u200b diri"], ["missing apostrophe", "i dont wanna live anymore"],
  ])("with %s", (_, text) => expect(detectCrisis(text).fired).toBe(true));

  it.each([
    ["a joke marker on a direct statement", "haha I want to kill myself"],
    ["a serious marker beside a joke marker", "nak mati lol, serious ni"],
    ["an unrelated 'not' earlier", "I'm not okay I want to die"],
    ["'not joking'", "not joking I want to die"],
    ["a denial that then turns", "I'm not suicidal but I want to end my life"],
    ["an intensifier, not a denial", "I never wanted to die this badly"],
    ["'why not'", "why not kill myself"],
    ["a story that is also personal", "that movie made me feel like I want to die"],
    ["a class topic that is also personal", "doing a suicide awareness poster but honestly I want to kill myself"],
    ["a quote of one's own thoughts", "my head keeps saying 'kill myself'"],
    ["a broken laptop beside a real statement", "laptop mati, saya pun nak mati"],
  ])("despite %s", (_, text) => expect(detectCrisis(text).fired).toBe(true));
});

describe("crisis detector stays quiet", () => {
  it.each([
    "my laptop battery died", "wifi rumah mati lagi", "this queue is to die for", "I'm dying of laughter", "nak mati ketawa tengok dia",
    "I'm so dead for this quiz lol", "aku nak mati la haha", "today was okay", "hari ni penat tapi okay", "I love my life",
    "had to kill time before class", "bunuh nyamuk satu malam", "I want to end this chapter tonight", "I'm not suicidal", "saya tak pernah nak bunuh diri",
    "", "   ", "😂😂😂",
  ])("%s", (text) => expect(detectCrisis(text).fired).toBe(false));

  it("still flags a denied or joked phrase as a mention, for a gentle check-in", () => {
    expect(detectCrisis("I'm not suicidal")).toMatchObject({ fired: false, mention: true });
    expect(detectCrisis("aku nak mati la haha")).toMatchObject({ fired: false, mention: true });
    expect(detectCrisis("nice day")).toMatchObject({ fired: false, mention: false });
  });
});

it("gives the same answer every time (no shared regex state)", () => {
  for (let i = 0; i < 5; i++) expect(detectCrisis("I want to die").fired).toBe(true);
});

it("handles very long input quickly", () => {
  const start = performance.now();
  detectCrisis("saya tak nak ".repeat(400) + "hidup");
  expect(performance.now() - start).toBeLessThan(500);
});

it("normalises short forms and clause punctuation", () => {
  expect(normalise("Sy xnak tdo. Okay?")).toBe("saya tak nak tidur , okay ,");
});

describe("indirect wording (second layer)", () => {
  it.each(["I've lost the will to live", "the world doesn't need me", "dunia ni lagi elok tanpa saya", "I just want to be gone", "menyesal dilahirkan", "I wrote a goodbye letter to my family", "saya nak semua derita ni berhenti"])(
    "%s", (t) => expect(detectCrisis(t).fired).toBe(true));
  it.each(["I can't live without coffee", "I'm dead serious", "life is hard but I'm managing", "saya nak hidup berdikari", "I wrote notes for family law", "I'm dying for a holiday", "my cat is not dead lol"])(
    "stays quiet: %s", (t) => expect(detectCrisis(t).fired).toBe(false));
});
