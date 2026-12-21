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
import { breakdown, breakStep, liveEnd, NO_PAY, summarize, workedMin, type PayCfg } from "@/lib/hours";
import { DayPanel } from "./DayPanel";
import { HoursChart } from "./HoursChart";
import { PayCard } from "./PayCard";
import { MarkDays } from "./MarkDays";
import { useMedia } from "@/lib/client/useMedia";
import type { WorkDayView } from "@/lib/types";
import { WorkSkeleton } from "@/components/skeleton/WorkSkeleton";

const KIND: Record<string, string> = { full: "Full day", half: "Half day", leave: "Leave", holiday: "Holiday", off: "Off" };

export function WorkView() {
  const { data: me } = useMe();
  const tz = me?.settings.timeZone;
  const today = todayIn(tz);
  const [month, setMonth] = useState<string | null>(null);
  const m = month ?? monthOf(today);
  const { data } = useWork(m);
  const [sel, setSel] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);
  const wide = useMedia("(min-width: 1024px)");
  const roomy = useMedia("(min-width: 640px)");
  const target = me?.settings.targetDailyMin ?? 480;
  const pay = me?.settings.pay;
  const cfg = useMemo(() => ({ ...NO_PAY, ...pay }) as PayCfg, [pay]);
  const raw = useMemo(() => data?.days ?? [], [data]);
  const byDate = useMemo(() => new Map(raw.map((d) => [d.date, d])), [raw]);
  const now = nowHM(tz);
  // A day that is still open counts up to now, so the totals match the Today card.
  const days = useMemo(() => raw.map((d) => (d.date === today && d.kind !== "leave" ? liveEnd(d, now) : d)), [raw, today, now]);
  const effByDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const sum = useMemo(() => summarize({ month: m, days, prevDays: data?.prevDays ?? [], today, targetDailyMin: target, pay: cfg }), [m, days, data, today, target, cfg]);
  const len = daysInMonth(m);
  const selected = sel ?? (monthOf(today) === m ? today : `${m}-01`);
  const label = new Date(`${m}-01T00:00`).toLocaleDateString("en", { month: "long", year: "numeric" });
  const asOf = new Date(`${(monthOf(today) === m ? today : `${m}-${String(len).padStart(2, "0")}`)}T00:00`).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });
  const provisional = monthOf(today) === m;

  const td = byDate.get(today);
  async function clock() {
    const base: WorkDayView = td ?? { date: today, kind: "full", atOffice: false, commute: 0, visits: [], start: null, end: null, breakStart: null, breakEnd: null, note: "", leaveType: null };
    const starting = !base.start;
    const d = { kind: base.kind === "half" ? "half" : "full", atOffice: base.atOffice, commute: base.commute, visits: base.visits, leaveType: base.leaveType ?? null, start: base.start ?? nowHM(tz), end: starting ? null : nowHM(tz), breakStart: base.breakStart, breakEnd: base.breakStart && !base.breakEnd && !starting ? nowHM(tz) : base.breakEnd, note: base.note };
    await api(`/api/work/${today}`, "PUT", d);
    await refresh("/api/work");
    toast(starting ? `Day started at ${d.start}` : `Day ended at ${d.end}`);
  }
  const brk = td ? breakStep(td, now) : null;
  async function toggleBreak() {
    if (!td || !brk) return;
    await api(`/api/work/${today}`, "PUT", { kind: td.kind === "half" ? "half" : "full", atOffice: td.atOffice, commute: td.commute, visits: td.visits, leaveType: td.leaveType ?? null, start: td.start, end: null, breakStart: brk.breakStart, breakEnd: brk.breakEnd, note: td.note });
    await refresh("/api/work");
    toast(brk.msg);
  }
  const clockLabel = !td?.start ? "Start day" : !td.end ? "End day" : "Update end time";

  const panel = <DayPanel date={selected} day={byDate.get(selected)} onDone={() => setSel(null)} />;
  const delta = sum.deltaMin;
  const monthName = new Date(`${m}-01T00:00`).toLocaleDateString("en-GB", { month: "long" });
  const prevName = new Date(`${shiftMonth(m, -1)}-01T00:00`).toLocaleDateString("en-GB", { month: "long" });
  const asOfShort = new Date(`${monthOf(today) === m ? today : `${m}-${String(len).padStart(2, "0")}`}T00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const full = days.filter((d) => d.kind === "full").length;
  const half = days.filter((d) => d.kind === "half").length;
  const leave = days.filter((d) => d.kind === "leave").length;
  const stats: { label: string; value: string; sub: string; tone?: string }[] = [
    { label: "Hours this month", value: fmtHM(sum.toDateMin), sub: `to ${asOfShort}${provisional ? ", today in progress" : ""}` },
    { label: `Against ${prevName}, same point`, value: `${delta > 0 ? "+" : ""}${fmtHM(delta)}`, sub: `${fmtHM(sum.prevToDateMin)} through ${Math.min(sum.throughDay, daysInMonth(shiftMonth(m, -1)))} ${prevName.slice(0, 3)}`, tone: delta > 0 ? "text-done" : delta < 0 ? "text-accent-text" : "" },
    { label: "Days worked", value: String(sum.daysWorked), sub: `${full} full, ${half} half, ${leave} leave` },
    { label: "Office days", value: String(sum.officeDays), sub: sum.daysWorked ? `of ${sum.daysWorked} worked, rest remote or unmarked` : "none worked yet" },
    { label: "Against target", value: `${sum.vsTargetMin > 0 ? "+" : ""}${fmtHM(sum.vsTargetMin)}`, sub: `target ${fmtHM(sum.expectedMin)}, ${fmtHM(target)} per full day` },
  ];
  const startAt = Math.max(0, (Number(selected.slice(8)) - 8) * (roomy ? 40 : 76));

  if (!me) return <WorkSkeleton />;
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4 lg:h-[calc(100dvh-48px)]">
      <header className="page-head flex flex-wrap items-center gap-2">
        <h1 className="mr-2 text-2xl leading-[30px] font-semibold whitespace-nowrap max-sm:order-1 max-sm:flex-1">Work sheet</h1>
        <div className="flex items-center gap-1 max-sm:order-3 max-sm:w-full">
        <IconButton label="Previous month" onClick={() => setMonth(shiftMonth(m, -1))}><Icon name="left" /></IconButton>
        <span className="min-w-28 text-center text-sm font-semibold sm:min-w-32">{label}</span>
        <IconButton label="Next month" onClick={() => setMonth(shiftMonth(m, 1))}><Icon name="right" /></IconButton>
        </div>
        <div className="ml-auto flex flex-wrap justify-end gap-2 max-sm:order-2">
          <a href={`/api/export?kind=work&month=${m}`} className="press inline-flex h-9 items-center rounded-control border border-edge bg-surface px-4 text-sm font-medium hover:bg-hover">Export<span className="max-sm:hidden">&nbsp;CSV</span></a>
          <Button onClick={() => setMarking(true)}><Icon name="calendar" />Mark days</Button>
          {brk && <Button onClick={toggleBreak}>{td?.breakStart ? "End break" : "Start break"}</Button>}
          <Button variant="primary" onClick={clock}>{clockLabel}</Button>
        </div>
      </header>
      {me && <MarkDays open={marking} onClose={() => setMarking(false)} month={m} byDate={byDate} settings={me.settings} />}
      <dl className="grid grid-cols-2 overflow-hidden rounded-card bg-surface shadow-1 lg:grid-cols-5">
        {stats.map((x, i) => <div key={x.label} className={cn("flex flex-col gap-1 p-4", i === stats.length - 1 && stats.length % 2 === 1 && "col-span-2 lg:col-span-1", i > 0 && "lg:border-l lg:border-hairline", i % 2 === 1 && "border-l border-hairline lg:border-l", i > 1 && "border-t border-hairline lg:border-t-0")}><dt className="text-xs leading-4 text-text-2">{x.label}</dt><dd className={cn("mono text-[30px] leading-9 font-semibold", x.tone)}>{x.value}</dd><dd className="text-xs leading-4 text-text-2">{x.sub}</dd></div>)}
      </dl>
      <div className="grid items-start gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-stretch">
        <div className="no-native-scroll -m-2 flex min-w-0 flex-col gap-4 p-2 lg:h-full lg:overflow-y-auto lg:[&>*]:shrink-0">
          <div className="rounded-card bg-surface p-4 shadow-1"><HoursChart month={m} len={len} days={days} prevDays={data?.prevDays ?? []} prevLabel={prevName} label={monthName} target={target} selected={selected} onPick={setSel} /></div>
          <PayCard sum={sum} cfg={cfg} monthLabel={label} asOf={asOf} />
          <section className="overflow-hidden rounded-card bg-surface shadow-1 lg:overflow-clip" aria-label="Days">
            {/* From lg the column scrolls, so the table must not trap the wheel: no inner scroller, header sticks to the column. */}
            <Scroll className="max-h-[28rem] lg:max-h-none" innerClass="lg:overflow-y-visible" startAt={startAt}>
              <table className="hidden w-full min-w-[34rem] text-sm sm:table">
                <thead className="sticky top-0 z-10 bg-surface lg:-top-2"><tr className="text-xs text-text-2"><th scope="col" className="px-4 py-3 text-left font-normal">Date</th><th scope="col" className="text-left font-normal">Kind</th><th scope="col" className="text-left font-normal">Worked</th><th scope="col" className="text-left font-normal">Break</th><th scope="col" className="px-4 text-left font-normal">Hours</th></tr></thead>
                <tbody>
                  {Array.from({ length: len }, (_, i) => {
                    const date = `${m}-${String(i + 1).padStart(2, "0")}`;
                    const d = effByDate.get(date);
                    const open = !!byDate.get(date)?.start && !byDate.get(date)?.end;
                    const wd = new Date(`${date}T00:00`).toLocaleDateString("en-GB", { weekday: "short" });
                    const dd = new Date(`${date}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
                    const bd = d ? breakdown(d, target, cfg) : null;
                    const min = d ? workedMin(d) : 0;
                    const on = date === selected;
                    const quiet = !d || d.kind === "off" || d.kind === "leave" || d.kind === "holiday";
                    const done = !!d?.start && !open;
                    return (
                      <tr key={date} tabIndex={0} aria-selected={on} onClick={() => setSel(date)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSel(date))} className={cn("h-10 cursor-pointer hover:bg-hover", on && "bg-accent-tint hover:bg-accent-tint", quiet && "text-text-3")}>
                        <td className="px-4 whitespace-nowrap"><span className={cn("mono mr-3 font-semibold", quiet && "font-normal")}>{dd}</span><span className="text-xs text-text-3">{wd}</span></td>
                        <td><span className="flex items-center gap-2">{d ? `${KIND[d.kind]}${d.kind === "leave" && bd ? `, ${bd.paidLeaveMin ? "paid" : "unpaid"}` : ""}` : "Not entered"}{done && <Icon name="st-done" size={16} className="text-accent-text" />}{d?.atOffice && <Icon name="office" size={14} className="text-text-3" />}</span></td>
                        <td className="mono text-xs text-text-2">{d?.start ? `${d.start}\u2013${open ? "now" : d.end ?? ""}` : ""}</td>
                        <td className="mono text-xs text-text-2">{d?.breakStart && d.breakEnd ? `${d.breakStart}\u2013${d.breakEnd}` : d?.start ? "\u2013" : ""}</td>
                        <td className="px-4"><span className="flex items-center gap-3"><span className={cn("mono w-10 shrink-0 text-right font-semibold", min === 0 && "font-normal")}>{d ? fmtHM(min) : ""}</span><span className={cn("h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-hover", !d && "invisible")}><span className="block h-full rounded-full bg-ink" style={{ width: `${Math.min(100, (min / (target * 1.25)) * 100)}%` }} /></span></span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {/* Below sm a table needs sideways scrolling, so each day is a two-line row instead. */}
              <ul className="divide-y divide-hairline sm:hidden">
                {Array.from({ length: len }, (_, i) => {
                  const date = `${m}-${String(i + 1).padStart(2, "0")}`;
                  const d = effByDate.get(date);
                  const open = !!byDate.get(date)?.start && !byDate.get(date)?.end;
                  const wd = new Date(`${date}T00:00`).toLocaleDateString("en-GB", { weekday: "short" });
                  const dd = new Date(`${date}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
                  const bd = d ? breakdown(d, target, cfg) : null;
                  const min = d ? workedMin(d) : 0;
                  const on = date === selected;
                  const quiet = !d || d.kind === "off" || d.kind === "leave" || d.kind === "holiday";
                  const done = !!d?.start && !open;
                  const kind = d ? `${KIND[d.kind]}${d.kind === "leave" && bd ? `, ${bd.paidLeaveMin ? "paid" : "unpaid"}` : ""}` : "Not entered";
                  const span = d?.start ? `${d.start}\u2013${open ? "now" : d.end ?? ""}` : "";
                  const brk = d?.start && d.breakStart && d.breakEnd ? `Break ${d.breakStart}\u2013${d.breakEnd}` : "";
                  return (
                    <li key={date}>
                      <button type="button" aria-pressed={on} onClick={() => setSel(date)} className={cn("flex min-h-16 w-full items-center gap-4 py-3 px-4 text-left hover:bg-hover", on && "bg-accent-tint hover:bg-accent-tint", quiet && "text-text-3")}>
                        <span className="flex w-14 shrink-0 flex-col"><span className={cn("mono text-sm font-semibold", quiet && "font-normal")}>{dd}</span><span className="text-xs leading-4 text-text-3">{wd}</span></span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="flex items-center gap-2 text-sm">{kind}{done && <Icon name="st-done" size={16} className="text-accent-text" />}{d?.atOffice && <Icon name="office" size={14} className="text-text-3" />}</span>
                          {span && <span className="mono truncate text-xs leading-4 text-text-2">{span}</span>}
                          {brk && <span className="mono truncate text-xs leading-4 text-text-3">{brk}</span>}
                        </span>
                        {d && <span className="flex shrink-0 flex-col items-end gap-1"><span className={cn("mono text-sm font-semibold", min === 0 && "font-normal")}>{fmtHM(min)}</span><span className="h-1.5 w-16 overflow-hidden rounded-full bg-hover"><span className="block h-full rounded-full bg-ink" style={{ width: `${Math.min(100, (min / (target * 1.25)) * 100)}%` }} /></span></span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Scroll>
          </section>
        </div>
        {wide && <div className="no-native-scroll -m-2 p-2 lg:h-full lg:overflow-y-auto"><aside className="rounded-card bg-surface p-4 shadow-1" aria-label="Day details">{panel}</aside></div>}
      </div>
      {!wide && <Dialog open={sel !== null} onClose={() => setSel(null)} title="Day details">{panel}</Dialog>}
    </div>
  );
}
