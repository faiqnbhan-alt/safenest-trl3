"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HandoffSummaryCard, SimulationLabel } from "@/components/HandoffSummaryCard";
import { HELPLINE } from "@/config/replies";
import { api, chatStore } from "@/lib/client/session";
import type { HandoffSummary } from "@/lib/handoff";

type Step = "consent" | "preview" | "done" | "declined";

export function Handoff() {
  const [step, setStep] = useState<Step>("consent");
  const [summary, setSummary] = useState<HandoffSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  useEffect(() => {
    let current = true;
    api.week().then((w) => { if (current) setSummary(w.summary); }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, []);
  // Move focus to the new step so keyboard and screen reader users follow along.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    heading.current?.focus();
  }, [step]);

  async function accept() {
    setBusy(true);
    try {
      const r = await api.handoff({ decision: "accepted", consent: true });
      setCode(r.caseCode ?? "");
      chatStore.set((s) => ({ ...s, support: null }));
      setFailed(false);
      setStep("done");
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }
  function decline() {
    chatStore.set((s) => ({ ...s, support: null }));
    setStep("declined"); // a "no" always works, even if the server does not
    api.handoff({ decision: "declined" }).catch(() => {});
  }

  const title = { consent: "Talk to a counselor", preview: "Check what would be shared", done: "Your place is held", declined: "That's completely okay" }[step];
  return (
    <div className="mx-auto w-full max-w-xl px-5 py-8">
      <SimulationLabel />
      <h1 ref={heading} tabIndex={-1} className="mt-4 text-3xl outline-none">{title}</h1>

      {step === "consent" && (
        <>
          <p className="mt-3">A UKM counselor would get a short, anonymous summary, so you wouldn&apos;t have to explain everything from the start. You choose whether that happens.</p>
          <ul className="mt-4 space-y-2">
            <li><strong>Shared:</strong> your trend, a level for each day and the main topics.</li>
            <li><strong>Never shared:</strong> your messages, name or device token.</li>
            <li><strong>Your choice:</strong> saying no changes nothing about how you use SafeNest.</li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            <button className="btn btn-main" onClick={() => setStep("preview")}>Show me the summary</button>
            <button className="btn btn-line" onClick={decline}>Not now</button>
          </div>
        </>
      )}

      {step === "preview" && (
        <>
          <p className="mt-3 mb-4">This is the whole summary. Nothing else would be included.</p>
          {summary && summary.days.length > 0 && <HandoffSummaryCard summary={summary} />}
          {summary && summary.days.length === 0 && <p className="rounded-2xl bg-lavender p-5">There&apos;s nothing to summarise yet. Talk with SafeNest first, or call {HELPLINE.name} at {HELPLINE.number} if you need someone now.</p>}
          {!summary && !failed && <p className="text-plum-soft">Preparing your summary…</p>}
          {failed && <p role="alert" className="mt-3 text-rose">The SafeNest server isn&apos;t answering, so the hand-off can&apos;t continue. {HELPLINE.name} is still there at {HELPLINE.number}.</p>}
          {summary && summary.days.length > 0 && (
            <label className="mt-5 flex items-start gap-3">
              <input type="checkbox" className="mt-1 size-5 accent-rose" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>I agree to share this summary with a counselor (simulated).</span>
            </label>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn btn-main" disabled={!agreed || busy} onClick={() => void accept()}>Share the summary</button>
            <button className="btn btn-line" onClick={decline}>Not now</button>
          </div>
        </>
      )}

      {step === "done" && (
        <>
          <p className="mt-3">In a real service, you&apos;d give this code to the counselor instead of your name.</p>
          <p data-testid="case-code" className="mt-4 w-fit rounded-2xl bg-plum px-6 py-4 font-heading text-3xl font-semibold tracking-wider text-white">{code}</p>
          <p className="mt-4">This code is simulated. No counselor has been contacted, and nobody will call you.</p>
          <p className="mt-2">If you need a real person now, call <a className="link" href={`tel:${HELPLINE.number}`}>{HELPLINE.name} {HELPLINE.number}</a>.</p>
          <Link href="/chat" className="btn btn-main mt-6">Back to chat</Link>
        </>
      )}

      {step === "declined" && (
        <>
          <p className="mt-3">Nothing was shared. I won&apos;t ask again today, and you can come back to this under My week.</p>
          <p className="mt-2">{HELPLINE.name} is always there at <a className="link" href={`tel:${HELPLINE.number}`}>{HELPLINE.number}</a>.</p>
          <Link href="/chat" className="btn btn-main mt-6">Back to chat</Link>
        </>
      )}
    </div>
  );
}
