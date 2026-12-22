"use client";
import { useState } from "react";
import { THRESHOLDS } from "@/config/thresholds";
import { LEVEL_COLOR, LEVEL_LABEL } from "@/lib/labels";
import type { Level } from "@/lib/risk/schema";

export interface ChartDay { label: string; name: string; day: { level: Level; risk: number } | null }

const W = 560, H = 230, LEFT = 66, RIGHT = 14, TOP = 10, BOTTOM = 34;
const y = (risk: number) => TOP + (1 - risk / 100) * (H - TOP - BOTTOM);
const { medium, high } = THRESHOLDS.level;
const BANDS: { level: Level; from: number; to: number; fill: string }[] = [
  { level: "high", from: high, to: 100, fill: "#f3ebfb" },
  { level: "medium", from: medium, to: high, fill: "#f9f4fd" },
  { level: "low", from: 0, to: medium, fill: "#ffffff" },
];

/** How heavy each day felt, over seven slots. Days without messages leave a gap. */
export function WeekChart({ days, caption }: { days: ChartDay[]; caption: string }) {
  const [active, setActive] = useState<number | null>(null);
  const step = (W - LEFT - RIGHT) / days.length;
  const x = (i: number) => LEFT + step * (i + 0.5);
  const points = days.flatMap((d, i) => (d.day ? [{ i, ...d.day }] : []));
  const shown = active === null ? null : days[active];

  return (
    <figure>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`${caption}. ${points.map((p) => `${days[p.i]!.name}: ${LEVEL_LABEL[p.level]}`).join(", ") || "No days yet"}.`}>
          {BANDS.map((b) => (
            <g key={b.level}>
              <rect x={LEFT} y={y(b.to)} width={W - LEFT - RIGHT} height={y(b.from) - y(b.to)} fill={b.fill} />
              <line x1={LEFT} x2={W - RIGHT} y1={y(b.from)} y2={y(b.from)} stroke="#d9c9ec" strokeWidth="1" />
              <text x={LEFT - 10} y={(y(b.from) + y(b.to)) / 2 + 5} textAnchor="end" fontSize="15" fill="#6b4661">{LEVEL_LABEL[b.level]}</text>
            </g>
          ))}
          {points.slice(1).map((p, k) => {
            const prev = points[k]!;
            return <line key={p.i} x1={x(prev.i)} y1={y(prev.risk)} x2={x(p.i)} y2={y(p.risk)} stroke="#6b4661" strokeWidth="2" strokeDasharray={p.i - prev.i > 1 ? "3 6" : undefined} strokeLinecap="round" />;
          })}
          {active !== null && <line x1={x(active)} x2={x(active)} y1={TOP} y2={H - BOTTOM} stroke="#b39ddf" strokeWidth="1.500" />}
          {points.map((p) => <circle key={p.i} cx={x(p.i)} cy={y(p.risk)} r={active === p.i ? 10 : 8} fill={LEVEL_COLOR[p.level]} stroke="#fff" strokeWidth="2.500" />)}
          {days.map((d, i) => <text key={i} x={x(i)} y={H - 10} textAnchor="middle" fontSize="15" fill="#6b4661">{d.label}</text>)}
          {days.map((d, i) => (
            <rect key={i} x={LEFT + step * i} y={0} width={step} height={H} fill="transparent" onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)} onPointerDown={() => setActive(i)} />
          ))}
        </svg>
        {shown && active !== null && (
          <div role="status" className="pointer-events-none absolute top-1 -translate-x-1/2 rounded-lg bg-plum px-3 py-1.5 text-sm whitespace-nowrap text-white" style={{ left: `${Math.min(86, Math.max(20, (x(active) / W) * 100))}%` }}>
            {shown.name}: {shown.day ? LEVEL_LABEL[shown.day.level] : "no messages"}
          </div>
        )}
      </div>
      <details className="mt-2 text-sm">
        <summary className="link w-fit text-plum-soft">Show as a table</summary>
        <table className="mt-2 w-full max-w-xs text-left">
          <caption className="sr-only">{caption}</caption>
          <thead><tr><th scope="col" className="py-1 font-semibold">Day</th><th scope="col" className="font-semibold">Level</th></tr></thead>
          <tbody>{days.map((d, i) => <tr key={i} className="border-t border-lavender"><th scope="row" className="py-1 font-normal">{d.name}</th><td>{d.day ? LEVEL_LABEL[d.day.level] : "No messages"}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
