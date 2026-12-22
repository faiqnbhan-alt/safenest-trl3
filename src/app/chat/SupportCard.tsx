"use client";
import Link from "next/link";
import type { Support } from "@/lib/support";

/** The gentle offers for Low, Medium and High. Crisis has its own card. */
export function SupportCard({ support, onDecline }: { support: Support; onDecline: () => void }) {
  if (support.offer === "none") {
    if (!support.tip) return null;
    return (
      <aside data-testid="tip-card" className="rounded-2xl bg-lavender px-4 py-3 text-sm">
        <p><strong>Something small to try:</strong> {support.tip}</p>
        {support.checkIns && <p className="mt-2 text-plum-soft">Come back tomorrow and tell me how it went, even in one line.</p>}
      </aside>
    );
  }
  const high = support.offer === "handoff";
  return (
    <aside data-testid="offer-card" className="rounded-2xl border-2 border-lilac bg-white p-4">
      <h2 className="text-lg">{high ? "You don't have to carry this alone" : "It's been a few hard days"}</h2>
      <p className="mt-1">
        {high
          ? "A counselor could take some of the weight. I can prepare a short summary, so you don't have to start from the beginning."
          : "Would it help to book a time with a counselor? You'd see exactly what gets shared before you agree. When you come back, I'll ask how things are."}
      </p>
      {support.tip && <p className="mt-2 text-sm text-plum-soft"><strong>Something small to try:</strong> {support.tip}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/handoff" className="btn btn-main">{high ? "Show me how it works" : "See how booking works"}</Link>
        <button className="btn btn-line" onClick={onDecline}>Not now</button>
      </div>
    </aside>
  );
}
