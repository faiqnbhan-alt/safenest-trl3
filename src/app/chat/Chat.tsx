"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bird, type BirdState } from "@/components/Bird";
import { CrisisCard } from "@/components/CrisisCard";
import { HELPLINE } from "@/config/replies";
import { ruleReply } from "@/lib/chat/reply-rules";
import { agreementStore, api, chatStore, inOrder, voiceStore, type ChatTurn } from "@/lib/client/session";
import { useHydrated } from "@/lib/client/store";
import { speak, stopSpeaking, useDictation } from "@/lib/client/voice";
import { detectCrisis, type CrisisResult } from "@/lib/risk/crisis";
import { scoreMessageOffline } from "@/lib/risk/engine";
import { supportFor } from "@/lib/support";
import { SupportCard } from "./SupportCard";
import { Welcome } from "./Welcome";

const GREETING = "Hi, I'm SafeNest, an AI companion. English, Malay, campur-campur, semua boleh. How has your day been?";
const CHECK_IN = "Welcome back. The last few days sounded heavy, so I wanted to check in. How are you today?";
const MAX = 1000;

export function Chat() {
  const hydrated = useHydrated();
  const agreement = agreementStore.use();
  if (!hydrated) return <div className="flex-1" aria-busy="true" />;
  return agreement === "none" ? <Welcome /> : <Conversation live={agreement === "live"} />;
}

function Conversation({ live }: { live: boolean }) {
  const { turns, crisis, support } = chatStore.use();
  const voice = voiceStore.use();
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(0);
  const waiting = pending > 0;
  const [speaking, setSpeaking] = useState(false);
  const [greeting, setGreeting] = useState(GREETING);
  const [askVoice, setAskVoice] = useState<false | "speak" | "read">(false);
  const [voiceLang, setVoiceLang] = useState<"en-MY" | "ms-MY">("en-MY");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const speakTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dictation = useDictation(useCallback((t: string) => setDraft(t.slice(0, MAX)), []));

  useEffect(() => {
    let current = true;
    api.week().then((w) => {
      const last = w.trend.days.at(-1);
      if (current && last && last.day !== w.today && w.trend.level !== "low") setGreeting(CHECK_IN);
    }, () => {});
    return () => { current = false; clearTimeout(speakTimer.current); stopSpeaking(); };
  }, []);
  useEffect(() => {
    if (turns.length) endRef.current?.scrollIntoView({ block: "end" });
  }, [turns.length, support, waiting, crisis]);

  function animateReply(text: string) {
    setSpeaking(true);
    if (voiceStore.get().readAloud && speak(text, () => setSpeaking(false))) return;
    clearTimeout(speakTimer.current);
    speakTimer.current = setTimeout(() => setSpeaking(false), Math.min(4500, 900 + text.length * 22));
  }

  /** Shows the message and checks it for a crisis at once, even while an earlier reply is still on its way. */
  function send() {
    const text = draft.trim();
    if (!text) return;
    dictation.cancel();
    // Runs in the browser before any network request, so 15999 never waits for a server.
    const local = detectCrisis(text);
    const mine: ChatTurn = { id: chatStore.get().turns.length, role: "user", text };
    chatStore.set((s) => ({
      turns: [...s.turns, mine],
      crisis: s.crisis || local.fired,
      support: local.fired ? supportFor("crisis") : null,
    }));
    setDraft("");
    // On a phone, closing the keyboard keeps the 15999 card in view.
    if (local.fired && window.matchMedia("(pointer: coarse)").matches) inputRef.current?.blur();
    else inputRef.current?.focus();
    setPending((n) => n + 1);
    void inOrder(() => answer(mine, local)).then(() => setPending((n) => n - 1));
  }

  async function answer(mine: ChatTurn, local: CrisisResult) {
    const now = chatStore.get().turns;
    if (!now.includes(mine)) return; // the chat was deleted while this message waited its turn
    const { text } = mine;
    // What came before this message, plus replies that have arrived since.
    const before = now.filter((t) => t.id < mine.id || t.role === "companion");
    const turn = before.filter((t) => t.role === "user").length;

    let reply: Omit<ChatTurn, "id">;
    try {
      const history = live ? before.slice(-8).map(({ role, text: t }) => ({ role, text: t })) : [];
      const r = await api.chat({ text, turn, externalAiAgreed: live, history });
      reply = { role: "companion", text: r.reply, uncounted: !r.counted, aiMissed: r.aiMissed };
      chatStore.set((s) => {
        const urgent = r.crisis || local.fired || s.support?.escalation === "crisis";
        return { ...s, crisis: s.crisis || r.crisis, support: urgent ? supportFor("crisis") : r.support };
      });
    } catch {
      // Server unreachable: the same rules run here in the browser.
      const score = scoreMessageOffline(text);
      reply = { role: "companion", text: ruleReply(text, score, { mention: local.mention, turn }), offline: true };
    }
    // "Delete my data" may have been used while the reply was on its way.
    if (!chatStore.get().turns.includes(mine)) return;
    chatStore.set((s) => ({ ...s, turns: [...s.turns, { id: s.turns.length, ...reply }] }));
    animateReply(reply.text);
  }

  function decline() {
    chatStore.set((s) => ({ ...s, support: null, turns: [...s.turns, { id: s.turns.length, role: "companion", text: "That's completely okay. The choice stays yours, and you can find it under My week whenever you like." }] }));
    // The offer is already gone from the screen. If saving fails, it may simply appear again later.
    api.handoff({ decision: "declined" }).catch(() => {});
  }

  function toggleMic() {
    if (dictation.listening) dictation.stop();
    else if (voice.agreed) dictation.start(voiceLang);
    else setAskVoice("speak");
  }

  function toggleReadAloud(on: boolean) {
    if (on && !voice.agreed) return setAskVoice("read");
    voiceStore.set((v) => ({ ...v, readAloud: on }));
    if (!on) { stopSpeaking(); setSpeaking(false); }
  }

  const state: BirdState = speaking ? "speaking" : dictation.listening || draft || waiting ? "listening" : "idle";
  const status = { speaking: "Replying to you", listening: waiting ? "Thinking it over" : "I'm listening", idle: "Here when you're ready" }[state];

  return (
    <div className="mx-auto flex w-full flex-1 flex-col md:grid md:grid-cols-[minmax(280px,38%)_1fr]">
      <section aria-label="Companion" className="on-plum flex items-center justify-center gap-3 bg-plum px-5 py-2 text-white sticky top-10 z-20 md:h-[calc(100dvh-6.25rem)] md:flex-col md:gap-6">
        <Bird state={state} className="w-16 md:w-72" />
        <div className="md:text-center">
          <h1 className="text-lg md:text-2xl">SafeNest</h1>
          <p className="text-sm text-lavender" data-testid="companion-state">{status}</p>
          <p className="text-xs text-lavender md:mt-1">{live ? "AI replies by Google Gemini" : "Offline replies"}</p>
        </div>
      </section>

      <section aria-label="Conversation" className="flex min-w-0 flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3 px-4 py-5 sm:px-6">
          <div role="log" aria-label="Messages" aria-live="polite" className="flex flex-col gap-3">
            <Bubble turn={{ id: -1, role: "companion", text: greeting }} />
            {turns.map((t) => <Bubble key={t.id} turn={t} />)}
          </div>
          {waiting && <p className="px-2 text-sm text-plum-soft">SafeNest is thinking…</p>}
          {/* Last in the conversation, so it stays on screen however long the chat is. */}
          {crisis && (
            <CrisisCard>
              <Link href="/handoff" className="btn text-white shadow-[inset_0_0_0_1.5px_white] hover:bg-white/10">See the counselor hand-off</Link>
            </CrisisCard>
          )}
          {!waiting && support && support.escalation !== "crisis" && <SupportCard support={support} onDecline={decline} />}
          <div ref={endRef} className="scroll-mb-44 md:scroll-mb-32" />
        </div>

        <div className="sticky bottom-0 border-t border-lavender bg-cream px-4 py-3 sm:px-6">
          <div className="mx-auto max-w-2xl">
            {askVoice && (
              <div role="group" aria-label="Voice notice" className="mb-3 rounded-2xl bg-lavender p-4 text-sm" data-testid="voice-notice">
                <p><strong>Voice is optional.</strong> Your browser&apos;s speech service may send your audio, or the replies it reads aloud, to an external company. SafeNest never stores audio.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="btn btn-main" onClick={() => { const wanted = askVoice; voiceStore.set((v) => ({ agreed: true, readAloud: v.readAloud || wanted === "read" })); setAskVoice(false); if (wanted === "speak") dictation.start(voiceLang); }}>Turn on voice</button>
                  <button className="btn btn-line" onClick={() => setAskVoice(false)}>Keep typing</button>
                </div>
              </div>
            )}
            {dictation.error && <p role="status" className="mb-2 text-sm text-rose">{dictation.error}</p>}
            <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <label htmlFor="message" className="sr-only">Your message</label>
              <textarea id="message" ref={inputRef} value={draft} rows={1} maxLength={MAX} placeholder="Type how today felt"
                className="field-sizing-content max-h-36 min-h-12 flex-1 resize-none rounded-3xl border-2 border-lilac bg-white px-4 py-2.5 placeholder:text-plum-soft"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
              {dictation.supported && (
                <button type="button" onClick={toggleMic} aria-pressed={dictation.listening} aria-label={dictation.listening ? "Stop voice input" : "Speak instead of typing"}
                  className="grid size-12 shrink-0 place-items-center rounded-full bg-lavender hover:bg-lilac aria-pressed:bg-rose aria-pressed:text-white">
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
                </button>
              )}
              <button type="submit" className="btn btn-main min-h-12 shrink-0" disabled={!draft.trim()}>Send</button>
            </form>
            {(dictation.supported || voice.readAloud) && (
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-plum-soft">
                <label className="flex min-h-8 items-center gap-2">
                  <input type="checkbox" className="size-4 accent-rose" checked={voice.readAloud} onChange={(e) => toggleReadAloud(e.target.checked)} />
                  Read replies aloud
                </label>
                {voice.agreed && (
                  <label className="flex min-h-8 items-center gap-2">I speak
                    <select className="rounded-md border border-lilac bg-white px-1 py-0.5" value={voiceLang} onChange={(e) => setVoiceLang(e.target.value as "en-MY" | "ms-MY")}>
                      <option value="en-MY">English</option><option value="ms-MY">Malay</option>
                    </select>
                  </label>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export function Bubble({ turn }: { turn: ChatTurn }) {
  const mine = turn.role === "user";
  return (
    <div className={`max-w-[85%] ${mine ? "self-end" : "self-start"}`} data-role={turn.role}>
      <p className={`rounded-3xl px-4 py-2.5 break-words whitespace-pre-wrap ${mine ? "rounded-br-md bg-plum text-white" : "rounded-bl-md bg-lavender"}`}>
        <span className="sr-only">{mine ? "You: " : "SafeNest: "}</span>{turn.text}
      </p>
      {turn.offline && <p className="mt-1 px-2 text-xs text-plum-soft">Offline reply. This message isn&apos;t counted in your week.</p>}
      {turn.aiMissed && <p className="mt-1 px-2 text-xs text-plum-soft">Gemini didn&apos;t answer, so this is an offline reply and may miss something. If you need someone now, call {HELPLINE.name} {HELPLINE.number}.</p>}
      {turn.uncounted && <p className="mt-1 px-2 text-xs text-plum-soft">This message couldn&apos;t be saved, so it isn&apos;t counted in your week.</p>}
    </div>
  );
}
