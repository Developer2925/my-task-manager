"use client";
import { fmtHM } from "@/lib/dates";
import { workedMin } from "@/lib/hours";
import type { WorkDayView } from "@/lib/types";

/** One bar per day of the month. Accent marks the selected day, the rest are neutral. */
export function HoursChart({ month, len, days, target, selected, onPick }: { month: string; len: number; days: WorkDayView[]; target: number; selected: string; onPick: (d: string) => void }) {
  const by = new Map(days.map((d) => [d.date, workedMin(d)]));
  const max = Math.max(target * 1.5, ...by.values());
  const W = 100 / len;
  return (
    <figure className="flex flex-col gap-2">
      <svg role="img" aria-label={`Hours worked per day in ${month}. Target ${fmtHM(target)} per day.`} viewBox="0 0 100 40" preserveAspectRatio="none" className="h-40 w-full">
        <line x1="0" x2="100" y1={40 - (target / max) * 36} y2={40 - (target / max) * 36} stroke="var(--edge)" strokeDasharray="1 1" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
        {Array.from({ length: len }, (_, i) => {
          const d = `${month}-${String(i + 1).padStart(2, "0")}`;
          const m = by.get(d) ?? 0;
          const h = (m / max) * 36;
          return (
            <g key={d} onClick={() => onPick(d)} className="cursor-pointer">
              <rect x={i * W} y={0} width={W} height={40} fill="transparent"><title>{`${d}: ${fmtHM(m)}`}</title></rect>
              {m > 0 && <rect x={i * W + W * 0.15} y={40 - h} width={W * 0.7} height={h} rx="0.4" fill={d === selected ? "var(--accent)" : "var(--edge)"} />}
            </g>
          );
        })}
      </svg>
      <figcaption className="flex justify-between text-xs text-text-3"><span>1</span><span className="mono">dashed line: {fmtHM(target)} target</span><span>{len}</span></figcaption>
    </figure>
  );
}
