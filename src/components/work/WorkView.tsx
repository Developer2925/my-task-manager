"use client";
import { useMemo, useState } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { Scroll } from "@/components/ui/Scroll";
import { toast } from "@/components/ui/Toast";
import { api, refresh, useMe, useWork } from "@/lib/client/api";
import { cn, nowHM, todayIn } from "@/lib/client/util";
import { daysInMonth, fmtHM, monthOf, shiftMonth } from "@/lib/dates";
import { breakdown, NO_PAY, summarize, travelOf, workedMin, type PayCfg } from "@/lib/hours";
import { DayPanel } from "./DayPanel";
import { HoursChart } from "./HoursChart";
import { PayCard } from "./PayCard";
import { useMedia } from "@/lib/client/useMedia";
import type { WorkDayView } from "@/lib/types";

const KIND: Record<string, string> = { full: "Full day", half: "Half day", leave: "Leave", holiday: "Holiday", off: "Off" };

export function WorkView() {
  const { data: me } = useMe();
  const tz = me?.settings.timeZone;
  const today = todayIn(tz);
  const [month, setMonth] = useState<string | null>(null);
  const m = month ?? monthOf(today);
  const { data } = useWork(m);
  const [sel, setSel] = useState<string | null>(null);
  const wide = useMedia("(min-width: 1024px)");
  const target = me?.settings.targetDailyMin ?? 480;
  const pay = me?.settings.pay;
  const cfg = useMemo(() => ({ ...NO_PAY, ...pay }) as PayCfg, [pay]);
  const days = useMemo(() => data?.days ?? [], [data]);
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const sum = useMemo(() => summarize({ month: m, days, prevDays: data?.prevDays ?? [], today, targetDailyMin: target, pay: cfg }), [m, days, data, today, target, cfg]);
  const len = daysInMonth(m);
  const selected = sel ?? (monthOf(today) === m ? today : `${m}-01`);
  const label = new Date(`${m}-01T00:00`).toLocaleDateString("en", { month: "long", year: "numeric" });
  const asOf = new Date(`${(monthOf(today) === m ? today : `${m}-${String(len).padStart(2, "0")}`)}T00:00`).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });
  const provisional = monthOf(today) === m;

  const td = byDate.get(today);
  async function clock() {
    const base: WorkDayView = td ?? { date: today, kind: "full", atOffice: false, visits: [], start: null, end: null, breakStart: null, breakEnd: null, note: "", leaveType: null };
    const starting = !base.start;
    const d = { kind: base.kind === "half" ? "half" : "full", atOffice: base.atOffice, visits: base.visits, leaveType: base.leaveType ?? null, start: base.start ?? nowHM(tz), end: starting ? null : nowHM(tz), breakStart: base.breakStart, breakEnd: base.breakEnd, note: base.note };
    await api(`/api/work/${today}`, "PUT", d);
    await refresh("/api/work");
    toast(starting ? `Day started at ${d.start}` : `Day ended at ${d.end}`);
  }
  const clockLabel = !td?.start ? "Start day" : !td.end ? "End day" : "Update end time";

  const panel = <DayPanel date={selected} day={byDate.get(selected)} onDone={() => setSel(null)} />;
  const delta = sum.deltaMin;
  const stats: [string, string, string][] = [
    [`${label.split(" ")[0]} so far`, fmtHM(sum.toDateMin), `${sum.daysWorked} days worked, ${sum.officeDays} at the office`],
    ["Vs last month, same point", `${delta > 0 ? "+" : ""}${fmtHM(delta)}`, `last month ${fmtHM(sum.prevToDateMin)} by day ${Math.min(sum.throughDay, daysInMonth(shiftMonth(m, -1)))}`],
    ["Average per worked day", fmtHM(sum.avgMin), `target ${fmtHM(target)}`],
    ["Against target", `${sum.vsTargetMin > 0 ? "+" : ""}${fmtHM(sum.vsTargetMin)}`, `expected ${fmtHM(sum.expectedMin)} so far`],
  ];

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5">
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-semibold">Work</h1>
        <div className="flex items-center"><IconButton label="Previous month" onClick={() => setMonth(shiftMonth(m, -1))}><Icon name="left" /></IconButton><span className="min-w-36 text-center text-sm font-medium">{label}</span><IconButton label="Next month" onClick={() => setMonth(shiftMonth(m, 1))}><Icon name="right" /></IconButton></div>
        <a href={`/api/export?kind=work&month=${m}`} className="press inline-flex h-9 items-center gap-2 rounded-control border border-edge bg-surface px-4 text-sm font-medium hover:bg-hover"><Icon name="download" />Export CSV</a>
        <Button variant="primary" onClick={clock}>{clockLabel}</Button>
      </header>
      {provisional && <p className="text-xs text-text-3">{label} is in progress. Totals change as you enter days.</p>}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([a, b, c]) => <div key={a} className="rounded-card bg-surface p-4 shadow-1"><dt className="text-xs text-text-3">{a}</dt><dd className="mono mt-1 text-2xl font-medium">{b}</dd><dd className="mt-1 text-xs text-text-3">{c}</dd></div>)}
      </dl>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <div className="rounded-card bg-surface p-4 shadow-1"><h2 className="mb-2 text-sm font-medium">Hours per day</h2><HoursChart month={m} len={len} days={days} target={target} selected={selected} onPick={setSel} /></div>
          <PayCard sum={sum} cfg={cfg} monthLabel={label} asOf={asOf} />
          <section className="rounded-card bg-surface p-2 shadow-1" aria-label="Days">
            <Scroll className="max-h-[32rem]">
              <table className="w-full min-w-[34rem] text-sm">
                <thead><tr className="text-xs text-text-3"><th scope="col" className="px-3 py-2 text-left font-normal">Day</th><th scope="col" className="text-left font-normal">Kind</th><th scope="col" className="text-left font-normal">Time</th><th scope="col" className="text-right font-normal">Worked</th><th scope="col" className="text-right font-normal">Leave</th><th scope="col" className="px-3 text-right font-normal">Travel</th></tr></thead>
                <tbody>
                  {Array.from({ length: len }, (_, i) => {
                    const date = `${m}-${String(i + 1).padStart(2, "0")}`;
                    const d = byDate.get(date);
                    const wd = new Date(`${date}T00:00`).toLocaleDateString("en", { weekday: "short" });
                    const bd = d ? breakdown(d, target, cfg) : null;
                    const on = date === selected;
                    return (
                      <tr key={date} tabIndex={0} aria-selected={on} onClick={() => setSel(date)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSel(date))} className={cn("cursor-pointer border-t border-hairline hover:bg-hover", on && "bg-hover", date === today && "font-medium")}>
                        <td className="px-3 py-2"><span className="mono">{String(i + 1).padStart(2, "0")}</span> <span className="text-text-3">{wd}</span></td>
                        <td>{d ? <>{KIND[d.kind]}{d.atOffice && <Icon name="office" size={12} className="ml-1.5 inline text-text-3" />}</> : <span className="text-text-3">Not entered</span>}</td>
                        <td className="mono text-text-2">{d?.start && d.end ? `${d.start}-${d.end}` : ""}</td>
                        <td className="mono text-right">{d && workedMin(d) ? fmtHM(workedMin(d)) : ""}</td>
                        <td className="mono text-right text-text-2">{bd && bd.paidLeaveMin + bd.unpaidLeaveMin ? `${fmtHM(bd.paidLeaveMin + bd.unpaidLeaveMin)} ${bd.paidLeaveMin ? "paid" : "unpaid"}` : ""}</td>
                        <td className="mono px-3 text-right text-text-2">{d && travelOf(d) ? travelOf(d).toLocaleString("en") : ""}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Scroll>
          </section>
        </div>
        {wide && <aside className="h-fit rounded-card bg-surface p-4 shadow-1 lg:sticky lg:top-8" aria-label="Day details">{panel}</aside>}
      </div>
      {!wide && <Dialog open={sel !== null} onClose={() => setSel(null)} title="Day details">{panel}</Dialog>}
    </div>
  );
}
