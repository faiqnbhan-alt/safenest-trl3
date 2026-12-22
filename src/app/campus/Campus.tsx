"use client";
import { useEffect, useState } from "react";
import { LEVEL_COLOR, LEVEL_LABEL, TOPIC_LABEL } from "@/lib/labels";
import type { Level, Topic } from "@/lib/risk/schema";

type Group = { faculty: string; enoughData: true; students: number; percent: Record<Level, number>; topTopic: Topic } | { faculty: string; enoughData: false };
const LEVELS: Level[] = ["low", "medium", "high"];

export function Campus() {
  const [data, setData] = useState<{ minGroupSize: number; groups: Group[] } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    fetch("/api/campus").then((r) => (r.ok ? r.json() : Promise.reject(new Error("status")))).then((d) => { if (current) setData(d); }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, []);
  const groups = [...(data?.groups ?? [])].sort((a, b) => (b.enoughData ? b.percent.high * 100 + b.percent.medium : -1) - (a.enoughData ? a.percent.high * 100 + a.percent.medium : -1));

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-6">
      <p className="w-fit rounded-md bg-lavender px-3 py-1.5 text-sm font-semibold">Synthetic data: these numbers are invented</p>
      <h1 className="mt-4 text-3xl">Where support is needed most</h1>
      <p className="mt-2 max-w-2xl text-plum-soft">
        Share of students at each level this week, by faculty. Shares are rounded to 5%. Groups under {data?.minGroupSize ?? 30} show no numbers, so nobody can be picked out.
      </p>
      {failed && <p role="alert" className="mt-6 text-rose">The campus view couldn&apos;t load because the server isn&apos;t answering. Reload to try again.</p>}
      {!data && !failed && <p className="mt-6 text-plum-soft">Loading…</p>}
      {data && (
        <>
          <ul aria-label="Levels" className="mt-6 flex flex-wrap gap-5 text-sm">
            {LEVELS.map((l) => <li key={l} className="flex items-center gap-2"><span aria-hidden="true" className="size-4 rounded" style={{ background: LEVEL_COLOR[l] }} />{LEVEL_LABEL[l]}</li>)}
          </ul>
          <ul className="mt-4 divide-y divide-lavender" data-testid="campus-groups">
            {groups.map((g) => (
              <li key={g.faculty} className="grid gap-x-6 gap-y-2 py-4 md:grid-cols-[17.5rem_1fr_10.5rem] md:items-center">
                <h2 className="font-body text-base font-semibold tracking-normal">{g.faculty}</h2>
                {g.enoughData ? (
                  <>
                    <div className="flex h-8 gap-0.5" role="img" aria-label={LEVELS.map((l) => `${LEVEL_LABEL[l]} ${g.percent[l]}%`).join(", ")}>
                      {LEVELS.filter((l) => g.percent[l] > 0).map((l) => (
                        <div key={l} title={`${g.faculty}: ${LEVEL_LABEL[l]} ${g.percent[l]}%`} style={{ width: `${g.percent[l]}%`, background: LEVEL_COLOR[l] }}
                          className={`grid min-w-8 place-items-center text-sm font-semibold first:rounded-l-md last:rounded-r-md ${l === "low" ? "text-plum" : "text-white"}`}>{g.percent[l]}%</div>
                      ))}
                    </div>
                    <p className="text-sm text-plum-soft">Top topic: {TOPIC_LABEL[g.topTopic]}</p>
                  </>
                ) : (
                  <p className="rounded-md border border-dashed border-lilac px-3 py-1.5 text-sm text-plum-soft md:col-span-2">Not enough data</p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
