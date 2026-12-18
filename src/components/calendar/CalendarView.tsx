"use client";
import { useEffect, useMemo, useState } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Scroll } from "@/components/ui/Scroll";
import { Segmented } from "@/components/ui/Segmented";
import { useEvents, useMe } from "@/lib/client/api";
import { cn, todayIn } from "@/lib/client/util";
import { EventDialog, type EventPreset } from "./EventDialog";
import { chipStyle } from "@/lib/palette";
import { TaskDialog } from "@/components/tasks/TaskDialog";
import type { EventView } from "@/lib/types";

type Mode = "day" | "week" | "month";
const HOUR = 48;
const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const add = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return fmt(d); };
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

interface Seg { e: EventView; day: string; s: number; en: number; col: number; cols: number }

/** Lane-pack overlapping timed events of one day into side-by-side columns. */
function pack(list: { e: EventView; s: number; en: number }[]): Seg[] {
  const sorted = [...list].sort((a, b) => a.s - b.s || b.en - a.en);
  const out: Seg[] = [];
  let cluster: Seg[] = [], end = -1;
  const close = () => { const n = Math.max(1, ...cluster.map((c) => c.col + 1)); cluster.forEach((c) => (c.cols = n)); out.push(...cluster); cluster = []; };
  for (const it of sorted) {
    if (it.s >= end && cluster.length) { close(); end = -1; }
    const used = new Set(cluster.filter((c) => c.en > it.s).map((c) => c.col));
    let col = 0; while (used.has(col)) col++;
    cluster.push({ e: it.e, day: "", s: it.s, en: it.en, col, cols: 1 });
    end = Math.max(end, it.en);
  }
  if (cluster.length) close();
  return out;
}

export function CalendarView() {
  const { data: me } = useMe();
  const tz = me?.settings.timeZone;
  const today = todayIn(tz);
  const [mode, setMode] = useState<Mode>("week");
  const [cur, setCur] = useState<string | null>(null);
  const anchor = cur ?? today;
  const weekStart = me?.settings.weekStart ?? 1;

  const days = useMemo(() => {
    if (mode === "day") return [anchor];
    const a = parse(anchor);
    if (mode === "week") { const off = (a.getDay() - weekStart + 7) % 7; const s = fmt(new Date(a.getFullYear(), a.getMonth(), a.getDate() - off)); return Array.from({ length: 7 }, (_, i) => add(s, i)); }
    const first = new Date(a.getFullYear(), a.getMonth(), 1);
    const off = (first.getDay() - weekStart + 7) % 7;
    const s = fmt(new Date(first.getFullYear(), first.getMonth(), 1 - off));
    return Array.from({ length: 42 }, (_, i) => add(s, i));
  }, [mode, anchor, weekStart]);

  const { data, isLoading } = useEvents(days[0], days[days.length - 1], !!me);
  const [edit, setEdit] = useState<EventView | null>(null);
  const [preset, setPreset] = useState<EventPreset | undefined>();
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<{ from: string; to: string | null } | null>(null);
  const [taskPreset, setTaskPreset] = useState<Parameters<typeof TaskDialog>[0]["preset"]>();
  const [taskOpen, setTaskOpen] = useState(false);
  const color = (a: string) => me?.accounts.find((x) => x.id === a)?.color ?? 1;

  const byDay = useMemo(() => {
    const m = new Map<string, EventView[]>();
    for (const e of data?.events ?? []) {
      const s = e.start.slice(0, 10);
      const last = e.allDay ? add(e.end.slice(0, 10), -1) : e.end.slice(0, 10);
      for (let d = s; d <= (last < s ? s : last) && d <= days[days.length - 1]; d = add(d, 1)) m.set(d, [...(m.get(d) ?? []), e]);
    }
    return m;
  }, [data, days]);

  const shift = (n: number) => {
    if (mode === "month") { const a = parse(anchor); a.setMonth(a.getMonth() + n, 1); setCur(fmt(a)); } else setCur(add(anchor, n * (mode === "week" ? 7 : 1)));
  };
  const title = mode === "month" ? parse(anchor).toLocaleDateString("en", { month: "long", year: "numeric" }) : mode === "day" ? parse(anchor).toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" }) : `${parse(days[0]).toLocaleDateString("en", { day: "numeric", month: "short" })} to ${parse(days[6]).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" })}`;
  /** First click sets "from", second sets "to" (either order), a third starts over. */
  const pick = (d: string) => setRange((r) => (!r || r.to ? { from: d, to: null } : d < r.from ? { from: d, to: r.from } : { from: r.from, to: d }));
  const lo = range?.from ?? "";
  const hi = range ? (range.to ?? range.from) : "";
  const inRange = (d: string) => !!range && d >= lo && d <= hi;
  useEffect(() => {
    if (!range) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector('[role="dialog"]') && setRange(null);
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [range]);
  const span = range ? Math.round((parse(hi).getTime() - parse(lo).getTime()) / 86400000) + 1 : 0;
  const short = (d: string) => parse(d).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });
  const newEventInRange = () => { setEdit(null); setPreset({ date: lo, endDate: hi, allDay: span > 1 }); setOpen(true); };
  const newTaskInRange = () => { setTaskPreset({ due: hi, sched: true, allDay: true, sDate: lo, eDate: hi }); setTaskOpen(true); };
  const openNew = (p?: EventPreset) => { setEdit(null); setPreset(p ?? { date: anchor }); setOpen(true); };
  const openEvent = (e: EventView) => { setEdit(e); setOpen(true); };

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-semibold">Calendar</h1>
        <Button onClick={() => setCur(null)}>Today</Button>
        <div className="flex"><IconButton label="Previous" onClick={() => shift(-1)}><Icon name="left" /></IconButton><IconButton label="Next" onClick={() => shift(1)}><Icon name="right" /></IconButton></div>
        <Segmented<Mode> label="View" value={mode} onChange={setMode} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]} />
        <Button variant="primary" onClick={() => openNew()}><Icon name="plus" />New event</Button>
      </header>
      <p className="text-sm font-medium" aria-live="polite">{title}</p>
      {range ? (
        <div role="region" aria-label="Selected dates" className="flex flex-wrap items-center gap-2 rounded-card bg-surface px-4 py-3 shadow-2">
          <p className="mr-auto text-sm"><span className="font-medium">{range.to && range.to !== range.from ? `${short(lo)} to ${short(hi)}` : short(lo)}</span> <span className="text-text-3">{range.to ? `${span} ${span === 1 ? "day" : "days"}` : "Click another date to make a range"}</span></p>
          <Button variant="primary" onClick={newEventInRange}><Icon name="calendar" />New event</Button>
          <Button onClick={newTaskInRange}><Icon name="tasks" />New task</Button>
          <Button variant="ghost" onClick={() => setRange(null)}>Clear</Button>
        </div>
      ) : <p className="text-xs text-text-3">Click a date, then another, to select a range and add an event or task to it.</p>}
      {data?.errors?.length ? <p role="alert" className="rounded-control bg-accent-tint px-3 py-2 text-sm text-accent-text">Some calendars could not be loaded: {data.errors.map((x) => x.message).join("; ")}. Reconnect the account in Settings.</p> : null}
      {me && me.accounts.every((a) => a.isDev) && <p className="rounded-control bg-hover px-3 py-2 text-sm text-text-2">You are signed in with the local dev user, which has no Google calendar. Sign in with Google to see and edit real events.</p>}
      {mode === "month" ? (
        <div className="rounded-card bg-surface p-2 shadow-1">
          <div className="grid grid-cols-7 text-center text-xs text-text-3">{days.slice(0, 7).map((d) => <span key={d} className="py-1">{parse(d).toLocaleDateString("en", { weekday: "short" })}</span>)}</div>
          <div className="grid grid-cols-7 gap-px bg-hairline">
            {days.map((d) => {
              const ev = byDay.get(d) ?? [];
              const dim = d.slice(0, 7) !== anchor.slice(0, 7);
              return (
                <div key={d} onClick={() => pick(d)} className={cn("min-h-24 cursor-pointer p-1", inRange(d) ? "bg-accent-tint" : dim ? "bg-page" : "bg-surface")}>
                  <button type="button" aria-pressed={inRange(d)} aria-label={`Select ${short(d)}`} className={cn("press mono flex size-6 items-center justify-center rounded-full text-xs", d === today ? "bg-accent text-white" : dim ? "text-text-3" : "", (d === lo || d === hi) && d !== today && "ring-2 ring-accent")}>{Number(d.slice(8))}</button>
                  {ev.slice(0, 3).map((e) => <button key={e.id + d} type="button" onClick={(ev) => { ev.stopPropagation(); openEvent(e); }} className="mt-0.5 block w-full truncate rounded px-1 text-left text-xs" style={chipStyle(e.colorId, color(e.accountId))}>{e.allDay ? "" : `${e.start.slice(11, 16)} `}{e.title}</button>)}
                  {ev.length > 3 && <p className="px-1 text-xs text-text-3">+{ev.length - 3} more</p>}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-card bg-surface shadow-1">
          <div className="grid" style={{ gridTemplateColumns: `3rem repeat(${days.length}, minmax(0,1fr))` }}>
            <span />
            {days.map((d) => <button key={d} type="button" onClick={() => pick(d)} aria-pressed={inRange(d)} className={cn("press py-2 text-center text-xs", d === today ? "font-medium text-accent-text" : "text-text-2", inRange(d) && "bg-accent-tint")}>{parse(d).toLocaleDateString("en", { weekday: "short" })} <span className="mono text-sm">{Number(d.slice(8))}</span></button>)}
          </div>
          <div className="grid border-y border-hairline" style={{ gridTemplateColumns: `3rem repeat(${days.length}, minmax(0,1fr))` }}>
            <span className="py-1 pr-1 text-right text-[11px] text-text-3">All day</span>
            {days.map((d) => <div key={d} className="flex min-h-7 flex-col gap-0.5 border-l border-hairline p-0.5">{(byDay.get(d) ?? []).filter((e) => e.allDay).map((e) => <button key={e.id} type="button" onClick={() => openEvent(e)} className="truncate rounded px-1 text-left text-xs" style={chipStyle(e.colorId, color(e.accountId))}>{e.title}</button>)}</div>)}
          </div>
          <Scroll className="max-h-[calc(100dvh-22rem)]" startAt={8 * HOUR - 8}>
            <div className="relative grid" style={{ gridTemplateColumns: `3rem repeat(${days.length}, minmax(0,1fr))`, height: 24 * HOUR }}>
              <div>{Array.from({ length: 24 }, (_, h) => <div key={h} style={{ height: HOUR }} className="mono pr-1 text-right text-[11px] text-text-3">{h ? `${pad(h)}:00` : ""}</div>)}</div>
              {days.map((d) => {
                const timed = (byDay.get(d) ?? []).filter((e) => !e.allDay).map((e) => {
                  const s = e.start.slice(0, 10) < d ? 0 : mins(e.start.slice(11, 16));
                  const en = e.end.slice(0, 10) > d ? 24 * 60 : Math.max(s + 20, mins(e.end.slice(11, 16)));
                  return { e, s, en };
                });
                return (
                  <div key={d} className="relative border-l border-hairline" onClick={(ev) => { if (ev.target !== ev.currentTarget) return; const y = ev.clientY - ev.currentTarget.getBoundingClientRect().top; const h = Math.floor(y / HOUR); openNew({ date: d, start: `${pad(h)}:00`, end: `${pad(Math.min(23, h + 1))}:00` }); }}>
                    {Array.from({ length: 24 }, (_, h) => <div key={h} style={{ height: HOUR }} className="pointer-events-none border-t border-hairline first:border-t-0" />)}
                    {pack(timed).map((s) => (
                      <button key={s.e.id} type="button" onClick={() => openEvent(s.e)} className="press absolute overflow-hidden rounded-md px-1.5 py-0.5 text-left text-xs shadow-1" style={{ top: (s.s / 60) * HOUR, height: Math.max(18, ((s.en - s.s) / 60) * HOUR - 2), left: `calc(${(s.col / s.cols) * 100}% + 1px)`, width: `calc(${100 / s.cols}% - 2px)`, ...chipStyle(s.e.colorId, color(s.e.accountId)) }}>
                        <span className="font-medium">{s.e.title}</span>
                        <span className="mono block opacity-80">{s.e.start.slice(11, 16)}</span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          </Scroll>
        </div>
      )}
      {!isLoading && (data?.events.length ?? 0) === 0 && <p className="text-center text-sm text-text-3">No events in this range. Click a day or press New event.</p>}
      <EventDialog event={edit} preset={preset} open={open} onClose={() => { setOpen(false); setRange(null); }} />
      <TaskDialog task={null} open={taskOpen} preset={taskPreset} onClose={() => { setTaskOpen(false); setRange(null); }} />
    </div>
  );
}
