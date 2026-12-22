"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bird, type BirdState } from "@/components/Bird";
import { HandoffSummaryCard, SimulationLabel } from "@/components/HandoffSummaryCard";
import { WeekChart, type ChartDay } from "@/components/WeekChart";
import { HELPLINE } from "@/config/replies";
import { buildKhyraWeek } from "@/lib/khyra";
import { LEVEL_LABEL } from "@/lib/labels";

/**
 * Each day has two beats: Khyra writes, then SafeNest answers and the chart updates.
 * Seven days and three hand-off beats take about 45 seconds.
 */
const WRITE_MS = 2200, REPLY_MS = 3000, HANDOFF_MS = 3000;
const CASE_CODE = "SIM-KHYRA7";

const OFFER: Record<string, string> = {
  low: "Low: a small coping tip, nothing more.",
  medium: "Medium: daily check-ins and an offer to book a counselor.",
  high: "High: a warm hand-off offer. Khyra decides.",
};

export function Demo() {
  const { days, handoff } = useMemo(() => buildKhyraWeek(), []);
  const [beat, setBeat] = useState(-1); // -1 = not started
  const [playing, setPlaying] = useState(false);
  const chatBeats = days.length * 2;
  const lastBeat = chatBeats + 2; // offer, summary, case code

  useEffect(() => {
    if (!playing) return;
    if (beat >= lastBeat) return;
    const wait = beat < 0 ? 0 : beat >= chatBeats - 1 ? HANDOFF_MS : beat % 2 === 0 ? WRITE_MS : REPLY_MS;
    const t = setTimeout(() => setBeat((b) => b + 1), wait);
    return () => clearTimeout(t);
  }, [playing, beat, lastBeat, chatBeats]);

  const started = beat >= 0;
  const finished = beat >= lastBeat;
  const dayIndex = Math.min(days.length - 1, Math.floor(Math.max(0, beat) / 2));
  const today = days[dayIndex]!;
  const replied = beat >= chatBeats || beat % 2 === 1;
  const scored = started ? dayIndex + (replied ? 1 : 0) : 0;
  const level = scored > 0 ? days[scored - 1]!.trend.level : null;
  const chart: ChartDay[] = days.map((d, i) => ({ label: `Day ${d.number}`, name: `Day ${d.number}`, day: i < scored ? d.summary : null }));
  const bird: BirdState = !started || finished ? "idle" : replied ? "speaking" : "listening";
  const handoffStep = beat - chatBeats; // 0 offer, 1 summary, 2 code

  const handoffRef = useRef<HTMLElement>(null);
  // Bring each hand-off beat into view, because it appears below the chart.
  useEffect(() => { if (handoffStep >= 0) handoffRef.current?.scrollIntoView({ block: "end" }); }, [handoffStep]);

  const reset = () => { setPlaying(false); setBeat(-1); };

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-3xl">Khyra&apos;s week</h1>
        <p data-testid="synthetic-label" className="rounded-md bg-lavender px-3 py-1.5 text-sm font-semibold">Synthetic demo: Khyra is not a real student</p>
      </div>
      <p className="mt-2 max-w-3xl text-plum-soft">Khyra is 20 and it&apos;s nearly exam week. Her messages are scripted. The levels, trend and replies are worked out live by the same engine as the app, on this device.</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button className="btn btn-main" onClick={() => { if (finished || !started) setBeat(0); setPlaying((p) => (finished || !started ? true : !p)); }}>
          {finished ? "Play again" : playing ? "Pause" : started ? "Continue" : "Play Khyra's week"}
        </button>
        <button className="btn btn-line" onClick={reset} disabled={!started}>Reset</button>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <section aria-label="Khyra's chat" className="on-plum flex min-h-[25rem] flex-col rounded-3xl bg-plum p-5 text-white">
          <div className="flex items-center gap-4">
            <Bird state={bird} className="w-28 shrink-0" />
            <p className="font-heading text-2xl font-semibold" data-testid="demo-day">{started ? `Day ${today.number}` : "Press play"}</p>
          </div>
          <div aria-live="polite" className="mt-4 flex flex-1 flex-col justify-end gap-3">
            {started ? (
              <>
                <p className="max-w-[88%] self-end rounded-3xl rounded-br-md bg-white px-4 py-2.5 text-plum"><span className="sr-only">Khyra: </span>{today.message}</p>
                {replied && <p className="max-w-[88%] self-start rounded-3xl rounded-bl-md bg-lavender px-4 py-2.5 text-plum"><span className="sr-only">SafeNest: </span>{today.reply}</p>}
              </>
            ) : <p className="text-lavender">Seven days in under a minute. No internet needed.</p>}
          </div>
        </section>

        <section aria-label="What SafeNest notices" className="min-w-0">
          <h2 className="text-xl" data-testid="demo-level">{level ? `Trend: ${LEVEL_LABEL[level]}` : "Trend"}</h2>
          <p className="mt-1 mb-3 min-h-6 text-plum-soft">{level ? OFFER[level] : "Each day adds one point. The trend looks at the whole week, not one message."}</p>
          <WeekChart days={chart} caption="How heavy each of Khyra's days felt" />
        </section>
      </div>

      {handoffStep >= 0 && (
        <section ref={handoffRef} aria-label="Hand-off" aria-live="polite" className="mt-6 grid scroll-mb-4 gap-5 rounded-3xl bg-lavender p-5 md:grid-cols-2" data-testid="demo-handoff">
          <div>
            <SimulationLabelOnLavender />
            <h2 className="mt-3 text-xl">Would you like to talk to a counselor?</h2>
            <p className="mt-1">SafeNest explains what would be shared. Khyra reads the summary, then agrees.</p>
            {handoffStep >= 2 && (
              <>
                <p className="mt-4 text-sm">Simulated case code</p>
                <p data-testid="demo-code" className="w-fit rounded-2xl bg-plum px-5 py-3 font-heading text-2xl font-semibold tracking-wider text-white">{CASE_CODE}</p>
                <p className="mt-3">{HELPLINE.name} {HELPLINE.number} stays on every screen, whatever she chooses.</p>
              </>
            )}
          </div>
          {handoffStep >= 1 && <HandoffSummaryCard summary={handoff} dayName={(_, i) => `Day ${i + 1}`} />}
        </section>
      )}
    </div>
  );
}

const SimulationLabelOnLavender = () => <div className="[&_p]:bg-white"><SimulationLabel /></div>;
