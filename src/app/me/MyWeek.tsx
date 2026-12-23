"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { WeekChart, type ChartDay } from "@/components/WeekChart";
import { CrisisCard } from "@/components/CrisisCard";
import { agreementStore, api, type MyWeek } from "@/lib/client/session";
import { LEVEL_LABEL, TOPIC_LABEL, dayLabel } from "@/lib/labels";
import { NEXT_STEP } from "@/lib/next-step";

function lastSeven(week: MyWeek): ChartDay[] {
  const end = Date.parse(`${week.today}T00:00:00Z`);
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(end - (6 - i) * 86_400_000).toISOString().slice(0, 10);
    const found = week.trend.days.find((d) => d.day === day);
    return { label: i === 6 ? "Today" : dayLabel(day), name: i === 6 ? "Today" : dayLabel(day, "long"), day: found ?? null };
  });
}

export function MyWeekView() {
  const [week, setWeek] = useState<MyWeek | null>(null);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [deleted, setDeleted] = useState(false);
  useEffect(() => {
    let current = true;
    api.week().then((w) => { if (current) { setWeek(w); setFailed(false); } }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [reload]);

  if (failed) return (
    <Page><p>Your week couldn&apos;t load because the SafeNest server isn&apos;t answering.</p><button className="btn btn-main mt-4" onClick={() => setReload((n) => n + 1)}>Try again</button></Page>
  );
  if (!week) return <Page><p className="text-plum-soft">Loading your week…</p></Page>;

  const empty = week.trend.days.length === 0;
  const step = NEXT_STEP[week.trend.reason];
  const offer = week.trend.level !== "low";
  return (
    <Page>
      {deleted && <p role="status" className="mb-5 rounded-xl bg-lavender px-4 py-3 font-medium">Deleted. This device has no SafeNest data left.</p>}
      {empty ? (
        <div className="rounded-2xl bg-lavender p-6">
          <h2 className="text-xl">Nothing here yet</h2>
          <p className="mt-1">Send a message or two and your week starts to appear. Only you can see it.</p>
          <Link href="/chat" className="btn btn-main mt-4">Start talking</Link>
        </div>
      ) : (
        <>
          {week.trend.reason === "crisis" && <div className="mb-6"><CrisisCard /></div>}
          <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1.6fr_1fr]">
            <section aria-labelledby="chart-title">
              <h2 id="chart-title" className="text-xl">
                {week.trend.early ? `${LEVEL_LABEL[week.trend.level]} so far` : `Trend: ${LEVEL_LABEL[week.trend.level]}`}
              </h2>
              <p className="mt-1 mb-4 text-plum-soft">How heavy each day felt, from what you wrote.</p>
              <WeekChart days={lastSeven(week)} caption="How heavy each of the last seven days felt" />
            </section>
            <div className="space-y-8">
              <section aria-labelledby="next-title" className="rounded-2xl bg-lavender p-5">
                <h2 id="next-title" className="text-lg">{step.title}</h2>
                <p className="mt-1">{step.body}</p>
                {offer
                  ? <Link href="/handoff" className="btn btn-main mt-4">See the counselor hand-off</Link>
                  : <Link href="/chat" className="btn btn-main mt-4">Go to chat</Link>}
              </section>
              <section aria-labelledby="topics-title">
                <h2 id="topics-title" className="text-lg">What came up most</h2>
                {week.summary.topics.length
                  ? <ol className="mt-2 list-inside list-decimal space-y-1">{week.summary.topics.map((t) => <li key={t}>{TOPIC_LABEL[t]}</li>)}</ol>
                  : <p className="mt-1 text-plum-soft">No clear topic yet.</p>}
              </section>
            </div>
          </div>
        </>
      )}
      <DeleteData onDeleted={() => { setDeleted(true); setReload((n) => n + 1); }} />
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-6">
      <h1 className="mb-5 text-3xl">Your week</h1>
      {children}
    </div>
  );
}

function DeleteData({ onDeleted }: { onDeleted: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const live = agreementStore.use() === "live";
  async function confirm() {
    setBusy(true);
    try {
      await api.deleteEverything();
      setError(false);
      dialog.current?.close();
      onDeleted();
    } catch {
      setError(true);
    }
    setBusy(false);
  }
  return (
    <section aria-labelledby="data-title" className="mt-12 border-t border-lavender pt-6">
      <h2 id="data-title" className="text-lg">Your data</h2>
      <p className="mt-1 max-w-xl text-plum-soft">SafeNest keeps a mood, topics and a level for each message. Delete them, along with this chat and your device token, whenever you want. Scores older than a week are removed automatically.</p>
      <button className="btn btn-line mt-4" onClick={() => dialog.current?.showModal()}>Delete my data</button>
      <dialog ref={dialog} aria-labelledby="delete-title" className="m-auto w-[min(92vw,26rem)] rounded-2xl bg-white p-6 text-plum backdrop:bg-plum/70">
        <h2 id="delete-title" className="text-xl">Delete everything?</h2>
        <p className="mt-2">This removes your week, your hand-off choices and this chat. It can&apos;t be undone.{live && " Messages already sent to Google can't be taken back."}</p>
        {error && <p role="alert" className="mt-3 text-rose">Nothing was deleted because the server isn&apos;t answering. Try again in a moment.</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <button className="btn btn-help" disabled={busy} onClick={() => void confirm()}>Delete everything</button>
          <button className="btn btn-line" onClick={() => dialog.current?.close()}>Keep my data</button>
        </div>
      </dialog>
    </section>
  );
}
