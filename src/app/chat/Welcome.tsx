"use client";
import { useEffect, useState } from "react";
import { agreementStore, api } from "@/lib/client/session";

/** Shown before the first message. In live mode it says clearly where messages go. */
export function Welcome() {
  const [mode, setMode] = useState<"loading" | "mock" | "live">("loading");
  const [ticked, setTicked] = useState(false);
  useEffect(() => {
    let current = true;
    // If the check fails, offline replies are the safe choice.
    api.status().then((s) => s.mode, () => "mock" as const).then((m) => { if (current) setMode(m); });
    return () => { current = false; };
  }, []);

  return (
    <div className="mx-auto w-full max-w-xl px-5 py-7">
      <h1 className="text-2xl">Before we start</h1>
      <ul className="mt-4 space-y-3">
        <li><strong>I&apos;m an AI, not a person or a counselor.</strong> I can listen and notice when a week is getting heavier. I can&apos;t diagnose anything.</li>
        <li><strong>This is a prototype.</strong> Please use made-up conversations, not your real private life.</li>
        <li><strong>Your words aren&apos;t saved.</strong> The chat disappears when you close this tab. The app keeps only mood, topics, a level and your hand-off choices, under a random token.</li>
      </ul>
      {mode === "live" && (
        <div className="mt-5 rounded-2xl bg-lavender p-5" data-testid="live-notice">
          <h2 className="text-lg">Messages go to an external AI provider</h2>
          <p className="mt-1">With AI replies on, what you type is sent to Google Gemini. Depending on the plan, Google may use it to improve its products and people may review it. Sent messages can&apos;t be taken back. Never include personal details.</p>
          <label className="mt-4 flex items-start gap-3">
            <input type="checkbox" className="mt-1 size-5 accent-rose" checked={ticked} onChange={(e) => setTicked(e.target.checked)} />
            <span>I am 18 or older, and I agree to my messages being sent to Google Gemini.</span>
          </label>
        </div>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        {mode === "live" && <button className="btn btn-main" disabled={!ticked} onClick={() => agreementStore.set("live")}>Start with AI replies</button>}
        <button className={`btn ${mode === "live" ? "btn-line" : "btn-main"}`} disabled={mode === "loading"} onClick={() => agreementStore.set("mock")}>
          {mode === "live" ? "Use offline replies instead" : "Start talking"}
        </button>
      </div>
      {mode !== "live" && <p className="mt-3 text-sm text-plum-soft">Offline mode: replies are prepared in the app. Nothing is sent to an AI provider.</p>}
    </div>
  );
}
