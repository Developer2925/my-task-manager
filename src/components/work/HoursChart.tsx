"use client";
import { fmtHM } from "@/lib/dates";
import { workedMin } from "@/lib/hours";
import type { WorkDayView } from "@/lib/types";

/**
 * One bar per day of the month. Ink bars, the selected day in the accent, dashes mark last month on the same day.
 * Numbers: a vertical label on every bar on small screens, a tooltip on hover from md up.
 */
export function HoursChart({ month, len, days, prevDays, prevLabel, label, target, selected, onPick }: { month: string; len: number; days: WorkDayView[]; prevDays: WorkDayView[]; prevLabel: string; label: string; target: number; selected: string; onPick: (d: string) => void }) {
  const by = new Map(days.map((d) => [d.date, workedMin(d)]));
  const prev = new Map(prevDays.map((d) => [Number(d.date.slice(8)), workedMin(d)]));
  const max = Math.max(target * 1.25, ...by.values(), ...prev.values()) * 1.3; // headroom so the labels clear the top
  const W = 100 / len;
  const y = (m: number) => 40 - (m / max) * 38;
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium">Hours per day</h2>
        <span className="flex items-center gap-4 text-xs text-text-2"><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[2px] bg-ink" />{label}</span><span className="flex items-center gap-1.5"><span className="h-0.5 w-3 bg-edge" />{prevLabel}, same day</span></span>
      </figcaption>
      <div className="relative">
      <svg role="img" aria-label={`Hours worked per day in ${month}. Target ${fmtHM(target)} per day.`} viewBox="0 0 100 40" preserveAspectRatio="none" className="h-44 w-full md:h-40">
        {[0, 1, 2].map((i) => <line key={i} x1="0" x2="100" y1={y((max / 2) * i) - (i === 0 ? 0.3 : 0)} y2={y((max / 2) * i) - (i === 0 ? 0.3 : 0)} stroke="var(--hairline)" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
        {Array.from({ length: len }, (_, i) => {
          const d = `${month}-${String(i + 1).padStart(2, "0")}`;
          const m = by.get(d) ?? 0;
          const pv = prev.get(i + 1) ?? 0;
          return (
            <g key={d}>
              {m > 0 && <rect x={i * W + W * 0.12} y={y(m)} width={W * 0.76} height={40 - y(m)} rx="0.5" fill={d === selected ? "var(--accent)" : "var(--ink)"} />}
              {pv > 0 && <line x1={i * W + W * 0.05} x2={i * W + W * 0.95} y1={y(pv)} y2={y(pv)} stroke="var(--edge)" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-0" aria-hidden>
        {Array.from({ length: len }, (_, i) => {
          const d = `${month}-${String(i + 1).padStart(2, "0")}`;
          const m = by.get(d) ?? 0;
          const pv = prev.get(i + 1) ?? 0;
          const top = Math.max(m, pv);
          const edge = i < len * 0.2 ? "left-0" : i > len * 0.8 ? "right-0" : "left-1/2 -translate-x-1/2";
          const day = new Date(`${d}T00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
          return (
            <div key={d} onClick={() => onPick(d)} className="group absolute inset-y-0 cursor-pointer" style={{ left: `${i * W}%`, width: `${W}%` }}>
              {m > 0 && <span className="mono absolute left-1/2 -translate-x-1/2 text-[10px] leading-none text-text-2 rotate-180 [writing-mode:vertical-rl] md:hidden" style={{ bottom: `calc(${((m / max) * 95).toFixed(2)}% + 4px)` }}>{fmtHM(m)}</span>}
              <span className={`pointer-events-none absolute z-10 hidden w-max rounded-control bg-ink px-2 py-1 text-xs leading-4 text-on-ink shadow-2 group-hover:md:block ${edge}`} style={{ bottom: `calc(${((top / max) * 95).toFixed(2)}% + 6px)` }}>
                <span className="block text-on-ink/70">{day}</span>
                <span className="mono block font-medium">{m > 0 ? fmtHM(m) : "No hours"}</span>
                {pv > 0 && <span className="mono block text-on-ink/70">{prevLabel} {fmtHM(pv)}</span>}
              </span>
            </div>
          );
        })}
      </div>
      </div>
      <div className="relative h-4 text-xs text-text-3" aria-hidden>{[1, 8, 15, 22, 29].filter((n) => n <= len).map((n) => <span key={n} className="mono absolute" style={{ left: `${((n - 0.5) / len) * 100}%`, transform: n === 1 ? "none" : "translateX(-50%)" }}>{n}</span>)}</div>
    </figure>
  );
}
