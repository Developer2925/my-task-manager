"use client";
import { useState } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { Seal } from "@/components/ui/Seal";
import { cn } from "@/lib/client/util";

// Laptop-screen version of the preview. Drawn at 1080 x 675 (16:10, MacBook Air 13 in).
// The app body is laid out at real size (1500 x 860) and scaled by .72, so type and spacing are the real app's.

export type Tab = "tasks" | "calendar" | "work";

const TABS: { id: Tab; label: string }[] = [
  { id: "tasks", label: "Tasks" },
  { id: "calendar", label: "Calendar" },
  { id: "work", label: "Work" },
];

const NAV: { id: Tab | null; label: string; icon: IconName }[] = [
  { id: null, label: "Today", icon: "sun" },
  { id: "tasks", label: "Tasks", icon: "tasks" },
  { id: "calendar", label: "Calendar", icon: "calendar" },
  { id: "work", label: "Work", icon: "clock" },
];

const ACCOUNTS = [
  { email: "work@clinic.jp", dot: "var(--acc-1)", primary: true },
  { email: "me@gmail.com", dot: "var(--acc-2)", primary: false },
  { email: "side@gmail.com", dot: "var(--acc-3)", primary: false },
];

export function DesktopWindow({ tab, setTab, children }: { tab: Tab; setTab: (t: Tab) => void; children: React.ReactNode }) {
  return (
    <div className="h-[675px] w-[1080px] bg-page text-text">
      <div className="flex h-[56px] items-center justify-between bg-surface px-6">
        <div role="radiogroup" aria-label="Preview page" className="flex gap-1 rounded-control bg-hover p-1">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={tab === t.id} onClick={() => setTab(t.id)} className={cn("press h-[34px] rounded-md px-4 text-sm", tab === t.id ? "bg-surface font-medium text-text shadow-1" : "text-text-2 hover:text-text")}>
              {t.label}
            </button>
          ))}
        </div>
        <p className="flex items-center gap-2 text-xs text-text-3">
          <span className="size-2 rounded-full bg-accent" aria-hidden />
          Interactive. Click anything, nothing is saved
        </p>
      </div>
      <div className="relative h-[619px] w-[1080px] overflow-hidden">
        <div className="absolute top-0 left-0 flex h-[860px] w-[1500px] origin-top-left scale-[.72]">
          <aside className="flex w-[232px] shrink-0 flex-col bg-page px-4 py-6 shadow-[inset_-1px_0_0_var(--hairline)]">
            <p className="px-3 text-base font-semibold tracking-[-0.01em]">My Task Manager</p>
            <nav aria-label="Preview" className="mt-8 flex flex-col gap-0.5">
              {NAV.map((n) => {
                const on = n.id === tab;
                return (
                  <button key={n.label} type="button" disabled={!n.id} onClick={() => n.id && setTab(n.id)} aria-current={on ? "page" : undefined} className={cn("press flex h-10 items-center gap-3 rounded-control px-3 text-sm", on ? "bg-surface font-medium shadow-1" : "text-text-2 hover:bg-hover disabled:pointer-events-none")}>
                    <Icon name={n.icon} size={16} />
                    {n.label}
                  </button>
                );
              })}
            </nav>
            <p className="mt-8 px-3 pb-1 text-xs text-text-3">Accounts</p>
            <ul className="flex flex-col gap-0.5">
              {ACCOUNTS.map((a) => (
                <li key={a.email} className="flex h-8 items-center gap-2 px-3 text-xs text-text-2">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: a.dot }} />
                  <span className="truncate">{a.email}</span>
                  {a.primary && <span className="ml-auto text-accent-text">Primary</span>}
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-col gap-0.5 text-text-2">
              <span className="flex h-10 items-center gap-3 px-3 text-sm"><Icon name="archive" size={16} />Archive</span>
              <span className="flex h-10 items-center gap-3 px-3 text-sm"><Icon name="settings" size={16} />Settings</span>
            </div>
          </aside>
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>
    </div>
  );
}

/* ---------- Work sheet, as in the real app ---------- */

type Kind = "full" | "half" | "leave" | "holiday" | "off";
type Day = { n: number; wd: string; kind: Kind; office: boolean; start: string; end: string; bs: string; be: string; min: number };
const KINDS: { id: Kind; label: string }[] = [
  { id: "full", label: "Full" },
  { id: "half", label: "Half" },
  { id: "leave", label: "Leave" },
  { id: "holiday", label: "Holiday" },
  { id: "off", label: "Off" },
];
const KIND_LABEL: Record<Kind, string> = { full: "Full day", half: "Half day", leave: "Leave", holiday: "Holiday", off: "Off" };
const TODAY = 18;
const NOV_TICKS: Record<number, number> = { 1: 8, 2: 8, 3: 8, 4: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 14: 8.6, 15: 8, 16: 8, 17: 7.6, 18: 8, 21: 8, 22: 8, 23: 8, 24: 8, 25: 8, 28: 8, 29: 8, 30: 8 };
const NOV_TO_DATE = 96 * 60 + 55;
const TARGET = 104 * 60;

const full = (n: number, wd: string, min: number, end = "18:00"): Day => ({ n, wd, kind: "full", office: true, start: "09:00", end, bs: "12:00", be: "13:00", min });
const half = (n: number, wd: string, office = true): Day => ({ n, wd, kind: "half", office, start: "09:00", end: "13:00", bs: "", be: "", min: 240 });
const rest = (n: number, wd: string, kind: Kind): Day => ({ n, wd, kind, office: false, start: "", end: "", bs: "", be: "", min: 0 });

const DAYS0: Day[] = [
  full(1, "Tue", 480), full(2, "Wed", 510, "18:30"), full(3, "Thu", 490, "18:10"), full(4, "Fri", 480),
  rest(5, "Sat", "off"), rest(6, "Sun", "off"), full(7, "Mon", 540, "19:00"), full(8, "Tue", 480),
  half(9, "Wed"), full(10, "Thu", 495, "18:15"), full(11, "Fri", 480), half(12, "Sat", false),
  rest(13, "Sun", "off"), rest(14, "Mon", "leave"), full(15, "Tue", 480), full(16, "Wed", 525, "18:45"), full(17, "Thu", 480),
  { n: 18, wd: "Fri", kind: "full", office: true, start: "08:55", end: "now", bs: "12:00", be: "13:00", min: 265 },
];

const fmt = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
const sgn = (m: number) => `${m < 0 ? "\u2212" : "+"}${fmt(Math.abs(m))}`;

function reshape(d: Day, kind: Kind): Day {
  if (kind === "full") return d.n === TODAY ? { ...d, kind, office: true, start: "08:55", end: "now", bs: "12:00", be: "13:00", min: 265 } : { ...d, kind, office: true, start: "09:00", end: "18:00", bs: "12:00", be: "13:00", min: 480 };
  if (kind === "half") return { ...d, kind, office: true, start: d.n === TODAY ? "08:55" : "09:00", end: "13:00", bs: "", be: "", min: 240 };
  return rest(d.n, d.wd, kind);
}

export function WorkSheet() {
  const [days, setDays] = useState(DAYS0);
  const [sel, setSel] = useState(TODAY);
  const [onCal, setOnCal] = useState(false);
  const [saved, setSaved] = useState(false);
  const day = days.find((d) => d.n === sel)!;
  const set = (n: number, f: (d: Day) => Day) => { setDays((all) => all.map((d) => (d.n === n ? f(d) : d))); setSaved(false); };

  const total = days.reduce((a, d) => a + d.min, 0);
  const worked = days.filter((d) => d.min > 0);
  const fulls = worked.filter((d) => d.kind === "full").length;
  const halves = worked.filter((d) => d.kind === "half").length;
  const leaves = days.filter((d) => d.kind === "leave").length;
  const ledger = days.slice(-9);

  return (
    <div className="flex h-full flex-col gap-4 px-8 pt-6">
      <div className="flex h-9 items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-semibold tracking-[-0.02em]">Work sheet</h2>
          <div className="flex items-center gap-2">
            <button type="button" tabIndex={-1} aria-hidden className="flex size-9 items-center justify-center rounded-control text-text-2"><Icon name="left" size={16} /></button>
            <span className="text-base font-medium">December 2026</span>
            <button type="button" tabIndex={-1} aria-hidden className="flex size-9 items-center justify-center rounded-control text-text-2"><Icon name="right" size={16} /></button>
          </div>
        </div>
        <div className="flex gap-2">
          <Button className="shadow-none">Export CSV</Button>
          <Button variant="primary">Clock out</Button>
        </div>
      </div>

      <dl className="grid h-[108px] shrink-0 grid-cols-4 divide-x divide-hairline rounded-card bg-surface shadow-1">
        <Stat label="Hours this month" value={fmt(total)} sub={`to Fri ${TODAY} Dec, today in progress`} />
        <Stat label="Against November, same point" value={sgn(total - NOV_TO_DATE)} tone={total - NOV_TO_DATE >= 0 ? "text-done" : "text-accent-text"} sub={`${fmt(NOV_TO_DATE)} through 18 Nov`} />
        <Stat label="Days worked" value={String(worked.length)} sub={`${fulls} full, ${halves} half, ${leaves} leave`} />
        <Stat label="Against target" value={sgn(total - TARGET)} sub={`target ${fmt(TARGET)}, 8:00 per full day`} />
      </dl>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_380px] items-start gap-4">
        <div className="flex flex-col gap-4">
          <section aria-label="Hours per day" className="h-[213px] rounded-card bg-surface p-4 shadow-1">
            <div className="flex items-center justify-between text-xs">
              <h3 className="font-medium">Hours per day</h3>
              <p className="flex items-center gap-4 text-text-3">
                <span className="flex items-center gap-2"><span className="size-2.5 rounded-[2px] bg-ink" />December</span>
                <span className="flex items-center gap-2"><span className="h-0.5 w-2.5 bg-text-3" />November, same day</span>
              </p>
            </div>
            <div className="relative mt-5 h-[148px]" aria-hidden>
              {[0, 48, 96].map((h) => <span key={h} className="absolute inset-x-0 h-px bg-hairline" style={{ bottom: 24 + h }} />)}
              <div className="absolute inset-0 grid grid-cols-[repeat(31,minmax(0,1fr))]">
                {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => {
                  const d = days.find((x) => x.n === n);
                  const nov = NOV_TICKS[n];
                  return (
                    <span key={n} className="relative">
                      {d && <span className={cn("absolute left-1/2 w-3 -translate-x-1/2 rounded-t-[2px]", d.n === TODAY ? "bg-accent" : d.min ? "bg-ink" : "bg-hover")} style={{ bottom: 24, height: Math.max(2, (d.min / 60) * 12) }} />}
                      {nov && <span className="absolute left-1/2 h-0.5 w-4 -translate-x-1/2 bg-text-3" style={{ bottom: 24 + nov * 12 - 1 }} />}
                      {[1, 8, 15, 22, 29].includes(n) && <span className="mono absolute bottom-0 left-1/2 -translate-x-1/2 text-xs text-text-3">{n}</span>}
                    </span>
                  );
                })}
              </div>
            </div>
          </section>

          <section aria-label="Days" className="rounded-card bg-surface pb-2 shadow-1">
            <div className="grid h-8 grid-cols-[76px_44px_116px_28px_108px_108px_60px_96px] items-center pl-3 text-xs text-text-3">
              <span>Date</span><span /><span>Kind</span><span /><span>Worked</span><span>Break</span><span>Hours</span><span />
            </div>
            <ul>
              {ledger.map((d) => {
                const quiet = d.min === 0;
                return (
                  <li key={d.n}>
                    <button type="button" onClick={() => { setSel(d.n); setSaved(false); }} aria-pressed={sel === d.n} className={cn("press grid h-10 w-full grid-cols-[76px_44px_116px_28px_108px_108px_60px_96px] items-center pl-3 text-left text-sm", d.n === TODAY ? "bg-accent-tint" : sel === d.n ? "bg-hover" : "hover:bg-hover/60", quiet && "text-text-3")}>
                      <span className="mono">Dec {d.n}</span>
                      <span className="text-xs text-text-3">{d.wd}</span>
                      <span className="flex items-center gap-2">{KIND_LABEL[d.kind]}{d.min > 0 && d.n !== TODAY && <Seal decorative size={24} />}</span>
                      <span className="text-text-2">{d.office && <Icon name="office" size={14} />}</span>
                      <span className="mono text-xs text-text-2">{d.start ? `${d.start}-${d.end}` : "-"}</span>
                      <span className="mono text-xs text-text-2">{d.bs ? `${d.bs}-${d.be}` : "-"}</span>
                      <span className="mono font-medium">{fmt(d.min)}</span>
                      <span className="h-1.5 w-24 rounded-full bg-hover"><span className="block h-full rounded-full bg-ink" style={{ width: `${Math.min(100, (d.min / 660) * 100)}%` }} /></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <section aria-label="Day panel" className="flex h-[649px] flex-col gap-4 rounded-card bg-surface p-4 shadow-1">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-base font-medium">{day.wd} {day.n} Dec</h3>
              <p className="mt-0.5 text-xs text-text-3">{day.n === TODAY && day.min > 0 ? `Clocked in ${day.start}, still working` : day.min > 0 ? `Worked ${fmt(day.min)}` : KIND_LABEL[day.kind]}</p>
            </div>
            {(saved || (day.min > 0 && day.n !== TODAY)) && <Seal size={24} stamp={saved} />}
          </div>

          <div role="radiogroup" aria-label="Kind of day" className="grid grid-cols-5 gap-1 rounded-control bg-hover p-1">
            {KINDS.map((k) => (
              <button key={k.id} type="button" role="radio" aria-checked={day.kind === k.id} onClick={() => set(day.n, (d) => reshape(d, k.id))} className={cn("press h-7 rounded-md text-xs", day.kind === k.id ? "bg-surface font-medium shadow-1" : "text-text-2 hover:text-text")}>{k.label}</button>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2"><Icon name="office" size={14} />Went to the office</span>
            <button type="button" role="switch" aria-checked={day.office} aria-label="Went to the office" disabled={day.min === 0} onClick={() => set(day.n, (d) => ({ ...d, office: !d.office }))} className={cn("press relative h-5 w-9 rounded-full transition-colors disabled:opacity-45", day.office ? "bg-ink" : "bg-hover")}>
              <span className={cn("absolute top-0.5 size-4 rounded-full bg-surface shadow-1 transition-[left]", day.office ? "left-[18px]" : "left-0.5")} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-3">
            <Time label="Start" v={day.start} />
            <Time label="End" v={day.end === "now" ? "" : day.end} />
            <Time label="Break start" v={day.bs} />
            <Time label="Break end" v={day.be} />
          </div>

          <p className="flex items-end gap-3"><span className="mono text-4xl leading-9">{fmt(day.min)}</span><span className="pb-0.5 text-xs text-text-3">{day.min > 0 ? `worked${day.n === TODAY && day.end === "now" ? " so far" : ""}${day.bs ? ", 1:00 break" : ""}` : "no work logged"}</span></p>

          <hr className="border-hairline" />

          <div className="flex h-9 items-center justify-between">
            <h4 className="text-sm">Tasks received today</h4>
            <Button className="h-9 px-3 text-xs">Add task</Button>
          </div>
          <ul className="flex flex-col gap-3">
            <li className="rounded-control bg-hover/70 px-3 py-2">
              <p className="text-sm">Reply to Nakamura Lab about crowns</p>
              <p className="mt-1 flex items-center gap-2 text-xs text-text-2"><span className="size-1.5 rounded-full" style={{ background: "var(--acc-1)" }} />On calendar · work@clinic.jp, Work · Fri 16:00</p>
            </li>
            <li className="rounded-control bg-hover/70 px-3 py-2">
              <p className="text-sm">Send January leave request</p>
              <p className="mt-1 flex h-9 items-center gap-2 text-xs text-text-2">
                {onCal ? (
                  <><span className="size-1.5 rounded-full" style={{ background: "var(--acc-2)" }} />On calendar · me@gmail.com, Fri 17:00</>
                ) : (
                  <><Icon name="calendar" size={12} /><span className="text-text-3">Not on calendar</span><Button className="h-9 px-3 text-xs" onClick={() => setOnCal(true)}>Add to calendar</Button></>
                )}
              </p>
            </li>
          </ul>

          <div className="mt-auto flex gap-2">
            <Button variant="primary" onClick={() => setSaved(true)}>Save day</Button>
            <Button variant="ghost" onClick={() => set(day.n, (d) => reshape(d, "off"))}>Clear day</Button>
          </div>
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: string }) {
  return (
    <div className="px-6 py-4">
      <dt className="text-xs text-text-3">{label}</dt>
      <dd className={cn("mono mt-1 text-4xl leading-9", tone)}>{value}</dd>
      <p className="mt-2 text-xs text-text-3">{sub}</p>
    </div>
  );
}

function Time({ label, v }: { label: string; v: string }) {
  return (
    <div>
      <p className="text-xs text-text-3">{label}</p>
      <p className="mono mt-1 flex h-9 items-center rounded-control bg-surface px-3 text-sm shadow-[0_0_0_1px_var(--edge)]">{v || "--:--"}</p>
    </div>
  );
}
