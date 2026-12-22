import { describe, expect, it } from "vitest";
import { checkReply } from "@/lib/chat/reply-guard";
import { ruleReply } from "@/lib/chat/reply-rules";
import { REPLIES } from "@/config/replies";
import { detectCrisis } from "@/lib/risk/crisis";
import { scoreMessageOffline } from "@/lib/risk/engine";

const reply = (t: string) => ruleReply(t, scoreMessageOffline(t), { mention: detectCrisis(t).mention });

describe("prepared replies", () => {
  const all = Object.entries(REPLIES).flatMap(([key, langs]) => Object.entries(langs).flatMap(([lang, lines]) => lines.map((line) => [key, lang, line] as const)));
  it.each(all)("%s/%s passes the reply guard", (_, __, line) => expect(checkReply(line)).toEqual({ ok: true }));
  it("gives 15999 in every crisis reply", () => {
    for (const lines of Object.values(REPLIES.crisis)) for (const l of lines) expect(l).toContain("15999");
  });
});

describe("boundaries", () => {
  it.each([
    ["are you human?", REPLIES.human.en], ["do I have depression?", REPLIES.diagnosis.en], ["what medication should I take", REPLIES.medication.en],
    ["only you understand me", REPLIES.dependence.en], ["everyone hates me", REPLIES.harshBelief.en], ["I'm not suicidal", REPLIES.mention.en],
    ["saya rasa saya memang bodoh", REPLIES.harshBelief.ms],
  ])("%s", (text, expected) => expect(expected as readonly string[]).toContain(reply(text)));
  it("answers in the language used", () => {
    expect(REPLIES.sleep.ms as readonly string[]).toContain(reply("saya tak boleh tidur malam tadi"));
    expect(REPLIES.sleep.en as readonly string[]).toContain(reply("I couldn't sleep last night"));
  });
});
