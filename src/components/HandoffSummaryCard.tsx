import { LEVEL_COLOR, LEVEL_LABEL, TOPIC_LABEL, dayLabel } from "@/lib/labels";
import type { HandoffSummary } from "@/lib/handoff";

/** Exactly what the simulated counselor view contains: nothing is added elsewhere. */
export function HandoffSummaryCard({ summary, dayName = (d) => dayLabel(d) }: { summary: HandoffSummary; dayName?: (day: string, index: number) => string }) {
  return (
    <div data-testid="handoff-summary" className="rounded-2xl border-2 border-dashed border-lilac bg-white p-5">
      <h3 className="text-lg">Anonymous summary</h3>
      <dl className="mt-3 space-y-3">
        <div><dt className="text-sm text-plum-soft">Overall trend</dt><dd className="font-semibold">{LEVEL_LABEL[summary.overall]}</dd></div>
        <div>
          <dt className="text-sm text-plum-soft">Days</dt>
          <dd className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {summary.days.map((d, i) => (
              <span key={d.day} className="inline-flex items-center gap-1.5 text-sm">
                <span aria-hidden="true" className="size-3 rounded-full" style={{ background: LEVEL_COLOR[d.level] }} />{dayName(d.day, i)} {LEVEL_LABEL[d.level]}
              </span>
            ))}
          </dd>
        </div>
        <div><dt className="text-sm text-plum-soft">Main topics</dt><dd>{summary.topics.map((t) => TOPIC_LABEL[t]).join(", ") || "None found"}</dd></div>
        {summary.crisisThisWeek && <div><dt className="text-sm text-plum-soft">Priority</dt><dd>A message this week suggested a crisis</dd></div>}
      </dl>
      <p className="mt-4 border-t border-lavender pt-3 text-sm text-plum-soft">Not included: anything you wrote, your name, or your device token.</p>
    </div>
  );
}

export function SimulationLabel() {
  return <p className="w-fit rounded-md bg-lavender px-3 py-1.5 text-sm font-semibold" data-testid="simulation-label">Simulation: nothing is sent to UKM or anyone else</p>;
}
