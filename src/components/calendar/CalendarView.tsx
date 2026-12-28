"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Scroll } from "@/components/ui/Scroll";
import { Segmented } from "@/components/ui/Segmented";
import { useEvents, useMe } from "@/lib/client/api";
import { cn, nowHM, todayIn } from "@/lib/client/util";
import { EventDialog, type EventPreset } from "./EventDialog";
import { DayCard } from "./DayCard";
import { EventPreview } from "./EventPreview";
import { EventTip, type Tip } from "./EventTip";
import { usePopover } from "@/components/ui/Popover";
import { chipStyle } from "@/lib/palette";
import { timeLabel } from "@/lib/eventTime";
import { TaskDialog } from "@/components/tasks/TaskDialog";
import type { AccountView, EventView } from "@/lib/types";
import { CalendarSkeleton } from "@/components/skeleton/CalendarSkeleton";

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
  const [mode, setMode] = useState<Mode>("month");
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
  const [preview, setPreview] = useState<EventView | null>(null);
  const [preset, setPreset] = useState<EventPreset | undefined>();
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<{ from: string; to: string | null } | null>(null);
  const [taskPreset, setTaskPreset] = useState<Parameters<typeof TaskDialog>[0]["preset"]>();
  const [taskOpen, setTaskOpen] = useState(false);
  const [miniShift, setMiniShift] = useState(0);
  const color = (a: string) => me?.accounts.find((x) => x.id === a)?.color ?? 1;
  // Hover card: mouse and keyboard focus only (touch has no hover), short delay in, instant out.
  const [tip, setTip] = useState<Tip | null>(null);
  const tipPop = useRef<HTMLDivElement>(null);
  const tipTimer = useRef(0);
  const keep = () => window.clearTimeout(tipTimer.current);
  const hide = () => { window.clearTimeout(tipTimer.current); tipTimer.current = window.setTimeout(() => setTip(null), 150); };
  const tipFor = (e: EventView) => {
    const show = (el: HTMLElement, wait: number) => { window.clearTimeout(tipTimer.current); tipTimer.current = window.setTimeout(() => setTip({ e, r: el.getBoundingClientRect() }), wait); };
    return {
      onMouseEnter: (ev: React.MouseEvent<HTMLElement>) => { if (matchMedia("(hover: hover)").matches) show(ev.currentTarget, 300); },
      onFocus: (ev: React.FocusEvent<HTMLElement>) => { if (ev.currentTarget.matches(":focus-visible")) show(ev.currentTarget, 0); },
      onMouseLeave: hide,
      onBlur: hide,
    };
  };
  useEffect(() => {
    const off = (e?: Event) => { if (e?.target instanceof Node && tipPop.current?.contains(e.target)) return; window.clearTimeout(tipTimer.current); setTip(null); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && off();
    window.addEventListener("scroll", off, true);
    window.addEventListener("pointerdown", off, true);
    window.addEventListener("keydown", esc);
    return () => { window.clearTimeout(tipTimer.current); window.removeEventListener("scroll", off, true); window.removeEventListener("pointerdown", off, true); window.removeEventListener("keydown", esc); };
  }, []);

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
    setMiniShift(0);
    if (mode === "month") { const a = parse(anchor); a.setMonth(a.getMonth() + n, 1); setCur(fmt(a)); } else setCur(add(anchor, n * (mode === "week" ? 7 : 1)));
  };
  const dm = (d: string, o: Intl.DateTimeFormatOptions) => parse(d).toLocaleDateString("en-GB", o);
  const title = mode === "month" ? dm(anchor, { month: "long", year: "numeric" }) : mode === "day" ? dm(anchor, { weekday: "long", day: "numeric", month: "long" }) : (() => {
    const [f, l] = [parse(days[0]), parse(days[6])];
    const sameMonth = f.getMonth() === l.getMonth();
    return `${sameMonth ? f.getDate() : dm(days[0], { day: "numeric", month: "short" })} \u2013 ${dm(days[6], { day: "numeric", month: "short", year: "numeric" })}`;
  })();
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
  const short = (d: string) => dm(d, { weekday: "short", day: "numeric", month: "short" });
  const newEventInRange = () => { setEdit(null); setPreset({ date: lo, endDate: hi, allDay: span > 1 }); setOpen(true); };
  const newTaskInRange = () => { setTaskPreset({ due: hi, sched: true, allDay: true, sDate: lo, eDate: hi }); setTaskOpen(true); };
  const openNew = (p?: EventPreset) => { setEdit(null); setPreset(p ?? { date: anchor }); setOpen(true); };
  const openEvent = (e: EventView) => setPreview(e);
  const editEvent = (e: EventView) => { setPreview(null); setEdit(e); setOpen(true); };

  const goto = (d: string) => { setCur(d); setMiniShift(0); };
  const now = nowHM(tz);
  const nowTop = (mins(now) / 60) * HOUR;

  if (!me) return <CalendarSkeleton />;
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4 lg:h-[calc(100dvh-48px)]">
      <header className="page-head flex flex-wrap items-center gap-2">
        <h1 className="mr-2 text-2xl leading-[30px] font-semibold">Calendar</h1>
        <Button onClick={() => goto(today)}>Today</Button>
        <div className="flex"><IconButton label="Previous" onClick={() => shift(-1)}><Icon name="left" /></IconButton><IconButton label="Next" onClick={() => shift(1)}><Icon name="right" /></IconButton></div>
        <p className="mr-auto text-sm font-semibold" aria-live="polite">{title}</p>
        <Segmented<Mode> label="View" value={mode} onChange={setMode} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]} />
        <Button variant="primary" onClick={() => openNew()}>New event</Button>
      </header>
      <div className="grid items-start gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[224px_minmax(0,1fr)] lg:items-stretch">
        <aside className="no-native-scroll -m-2 flex flex-col gap-4 p-2 lg:h-full lg:overflow-y-auto lg:[&>*]:shrink-0">
          <div className="rounded-card bg-surface p-3 shadow-1 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none"><MiniMonth anchor={anchor} today={today} weekStart={weekStart} shift={miniShift} setShift={setMiniShift} onPick={goto} accounts={me?.accounts ?? []} onEvent={openEvent} onAdd={(d) => openNew({ date: d })} inView={(d) => d >= days[0] && d <= days[days.length - 1] && mode !== "month"} /></div>
          <div className="hidden lg:block"><Calendars accounts={me?.accounts ?? []} /></div>
        </aside>
        <div className={cn("no-native-scroll -m-2 flex min-w-0 flex-col gap-3 p-2 lg:h-full", mode === "month" ? "lg:overflow-y-auto lg:[&>*]:shrink-0" : "lg:min-h-0")}>
          {range ? (
            <div role="region" aria-label="Selected dates" className="flex flex-wrap items-center gap-2 rounded-card bg-surface px-4 py-3 shadow-2">
              <p className="mr-auto text-sm"><span className="font-medium">{range.to && range.to !== range.from ? `${short(lo)} to ${short(hi)}` : short(lo)}</span> <span className="text-text-3">{range.to ? `${span} ${span === 1 ? "day" : "days"}` : "Click another date to make a range"}</span></p>
              <Button variant="primary" onClick={newEventInRange}><Icon name="calendar" />New event</Button>
              <Button onClick={newTaskInRange}><Icon name="tasks" />New task</Button>
              <Button variant="ghost" onClick={() => setRange(null)}>Clear</Button>
            </div>
          ) : null}
          {data?.errors?.length ? <p role="alert" className="rounded-control bg-accent-tint px-3 py-2 text-sm text-accent-text">Some calendars could not be loaded: {data.errors.map((x) => x.message).join("; ")}. Reconnect the account in Settings.</p> : null}
          {me && me.accounts.every((a) => a.isDev) && <p className="rounded-control bg-hover px-3 py-2 text-sm text-text-2">You are signed in with the local dev user, which has no Google calendar. Sign in with Google to see and edit real events.</p>}
          {mode === "month" ? (
            <div className="rounded-card bg-surface p-2 shadow-1">
              <div className="grid grid-cols-7 text-center text-xs text-text-3">{days.slice(0, 7).map((d) => <span key={d} className="py-1">{dm(d, { weekday: "short" })}</span>)}</div>
              <div className="grid grid-cols-7 gap-px bg-hairline">
                {days.map((d) => {
                  const ev = byDay.get(d) ?? [];
                  const dim = d.slice(0, 7) !== anchor.slice(0, 7);
                  return (
                    <div key={d} onClick={() => pick(d)} className={cn("min-h-24 cursor-pointer p-1", inRange(d) ? "bg-accent-tint" : dim ? "bg-page" : "bg-surface")}>
                      <button type="button" aria-pressed={inRange(d)} aria-label={`Select ${short(d)}`} className={cn("press mono flex size-6 items-center justify-center rounded-full text-xs", d === today ? "bg-accent text-white" : dim ? "text-text-3" : "", (d === lo || d === hi) && d !== today && "ring-2 ring-accent")}>{Number(d.slice(8))}</button>
                      {ev.slice(0, 3).map((e) => <button key={e.id + d} type="button" {...tipFor(e)} onClick={(ev) => { ev.stopPropagation(); openEvent(e); }} className={`mt-0.5 block w-full truncate rounded px-1 text-left text-xs ${e.cancelled ? "line-through opacity-60" : e.done ? "opacity-60" : ""}`} style={chipStyle(e.colorId, color(e.accountId))}>{e.done && <Icon name="check" size={12} className="mr-0.5 inline align-[-1px]" />}{e.allDay ? "" : `${e.start.slice(11, 16)} `}{e.title}</button>)}
                      {ev.length > 3 && <p className="px-1 text-xs text-text-3">+{ev.length - 3} more</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-card bg-surface shadow-1 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
              <div className="grid border-b border-hairline" style={{ gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0,1fr))` }}>
                <span />
                {days.map((d) => <button key={d} type="button" onClick={() => pick(d)} aria-pressed={inRange(d)} className={cn("press flex flex-col items-center gap-1 py-2 text-xs text-text-2", inRange(d) && "bg-accent-tint")}>{dm(d, { weekday: "short" })}<span className={cn("mono flex size-8 items-center justify-center rounded-full text-base font-semibold", d === today ? "bg-accent text-white" : "text-text")}>{Number(d.slice(8))}</span></button>)}
              </div>
              {days.some((d) => (byDay.get(d) ?? []).some((e) => e.allDay)) && (
                <div className="grid border-b border-hairline" style={{ gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0,1fr))` }}>
                  <span className="py-1 pr-2 text-right text-xs text-text-3">All day</span>
                  {days.map((d) => <div key={d} className="flex min-h-7 flex-col gap-0.5 border-l border-hairline p-0.5">{(byDay.get(d) ?? []).filter((e) => e.allDay).map((e) => <button key={e.id} type="button" {...tipFor(e)} onClick={() => openEvent(e)} className={`truncate rounded-control px-2 py-0.5 text-left text-xs font-medium ${e.cancelled ? "line-through opacity-60" : e.done ? "opacity-60" : ""}`} style={chipStyle(e.colorId, color(e.accountId))}>{e.done && <Icon name="check" size={12} className="mr-0.5 inline align-[-1px]" />}{e.title}</button>)}</div>)}
                </div>
              )}
              <Scroll className="max-h-[calc(100dvh-17rem)] min-h-80 lg:max-h-none lg:flex-1" startAt={8 * HOUR - 8}>
                <div className="relative grid" style={{ gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0,1fr))`, height: 24 * HOUR }}>
                  <div>{Array.from({ length: 24 }, (_, h) => <div key={h} style={{ height: HOUR }} className="mono -translate-y-2 pr-2 text-right text-xs leading-4 text-text-3">{h ? `${pad(h)}:00` : ""}</div>)}</div>
                  {days.map((d) => {
                    const timed = (byDay.get(d) ?? []).filter((e) => !e.allDay).map((e) => {
                      const s = e.start.slice(0, 10) < d ? 0 : mins(e.start.slice(11, 16));
                      const en = e.end.slice(0, 10) > d ? 24 * 60 : Math.max(s + 20, mins(e.end.slice(11, 16)));
                      return { e, s, en };
                    });
                    return (
                      <div key={d} className={cn("relative border-l border-hairline", d === today && "bg-accent-tint")} onClick={(ev) => { if (ev.target !== ev.currentTarget) return; const y = ev.clientY - ev.currentTarget.getBoundingClientRect().top; const h = Math.floor(y / HOUR); openNew({ date: d, start: `${pad(h)}:00`, end: `${pad(Math.min(23, h + 1))}:00` }); }}>
                        {Array.from({ length: 24 }, (_, h) => <div key={h} style={{ height: HOUR }} className="pointer-events-none border-t border-hairline first:border-t-0" />)}
                        {pack(timed).map((s) => {
                          const h = Math.max(20, ((s.en - s.s) / 60) * HOUR - 2), short = h < 40;
                          const st = s.e.start.slice(11, 16);
                          return (
                            <button key={s.e.id} type="button" {...tipFor(s.e)} onClick={() => openEvent(s.e)} className={cn("press absolute flex overflow-hidden rounded-control px-2 text-left text-xs leading-4", short ? "items-center gap-1.5" : "flex-col py-1")} style={{ top: (s.s / 60) * HOUR, height: h, left: `calc(${(s.col / s.cols) * 100}% + 2px)`, width: `calc(${100 / s.cols}% - 4px)`, ...chipStyle(s.e.colorId, color(s.e.accountId)) }}>
                              {/* The time never shrinks and never cuts mid-line; a long title is clamped with an ellipsis instead. */}
                              {short ? (
                                <>
                                  <span className={`min-w-0 flex-1 truncate font-medium ${s.e.cancelled ? "line-through opacity-60" : s.e.done ? "opacity-60" : ""}`}>{s.e.done && <Icon name="check" size={12} className="mr-0.5 inline align-[-1px]" />}{s.e.title}</span>
                                  <span className="mono shrink-0">{st}</span>
                                </>
                              ) : (
                                <span className="@container flex w-full min-w-0 flex-col">
                                  <span className={`font-medium break-words ${s.e.cancelled ? "line-through opacity-60" : s.e.done ? "opacity-60" : ""}`} style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: Math.max(1, Math.floor((h - 24) / 16)), overflow: "hidden" }}>{s.e.done && <Icon name="check" size={12} className="mr-0.5 inline align-[-1px]" />}{s.e.title}</span>
                                  <span className="mono whitespace-nowrap"><span className="@[5.5rem]:hidden">{st}</span><span className="hidden @[5.5rem]:inline">{timeLabel(s.e)}</span></span>
                                </span>
                              )}
                            </button>
                          );
                        })}
                        {d === today && <span aria-hidden className="pointer-events-none absolute right-0 left-0 z-10 h-0.5 bg-accent" style={{ top: nowTop }}><span className="absolute -top-[3px] -left-1 size-2 rounded-full bg-accent" /></span>}
                      </div>
                    );
                  })}
                </div>
              </Scroll>
            </div>
          )}
          {!range && <p className="text-xs text-text-3">Click a date, then another, to select a range and add an event or task to it.</p>}
          {!isLoading && (data?.events.length ?? 0) === 0 && <p className="text-center text-sm text-text-3">No events in this range. Click a day or press New event.</p>}
        </div>
      </div>
      <EventTip tip={tip} me={me} pop={tipPop} onEnter={keep} onLeave={hide} />
      <EventPreview event={preview} onClose={() => setPreview(null)} onEdit={editEvent} />
      <EventDialog event={edit} preset={preset} open={open} onClose={() => { setOpen(false); setRange(null); }} />
      <TaskDialog task={null} open={taskOpen} preset={taskPreset} onClose={() => { setTaskOpen(false); setRange(null); }} />
    </div>
  );
}

function MiniMonth({ anchor, today, weekStart, shift, setShift, onPick, accounts, onEvent, onAdd, inView }: { anchor: string; today: string; weekStart: number; shift: number; setShift: (n: number) => void; onPick: (d: string) => void; accounts: AccountView[]; onEvent: (e: EventView) => void; onAdd: (d: string) => void; inView: (d: string) => boolean }) {
  const { anchor: cell, pop, pos, showAt, close } = usePopover<HTMLButtonElement>(380, 300);
  const [day, setDay] = useState<string | null>(null);
  const choose = (d: string, el: HTMLButtonElement) => {
    if (pos && day === d) return close();
    setDay(d);
    onPick(d);
    showAt(el);
  };
  const done = () => { close(); cell.current?.focus(); };
  const a = parse(anchor);
  const first = new Date(a.getFullYear(), a.getMonth() + shift, 1);
  const off = (first.getDay() - weekStart + 7) % 7;
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - off);
  const cells = Array.from({ length: 42 }, (_, i) => fmt(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
  const head = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 7 + weekStart + i).toLocaleDateString("en-GB", { weekday: "narrow" }));
  return (
    <section aria-label="Month" className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">{first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p>
        <div className="flex"><IconButton label="Previous month" className="size-7" onClick={() => setShift(shift - 1)}><Icon name="left" size={14} /></IconButton><IconButton label="Next month" className="size-7" onClick={() => setShift(shift + 1)}><Icon name="right" size={14} /></IconButton></div>
      </div>
      <div className="grid grid-cols-7 text-center text-xs leading-4 text-text-2">{head.map((h, i) => <span key={i} className="py-1">{h}</span>)}</div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((d, i) => {
          const dim = d.slice(0, 7) !== fmt(first).slice(0, 7);
          const band = inView(d);
          const col = i % 7;
          return (
            <button key={d} type="button" aria-haspopup="dialog" aria-expanded={!!pos && day === d} onClick={(e) => choose(d, e.currentTarget)} aria-label={parse(d).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} aria-current={d === today ? "date" : undefined} className={cn("press mono flex h-7 items-center justify-center text-xs", band && "bg-hover", band && col === 0 && "rounded-l-control", band && col === 6 && "rounded-r-control")}>
              <span className={cn("flex size-7 items-center justify-center rounded-full", d === today ? "bg-ink font-semibold text-on-ink" : dim ? "text-text-3" : "text-text")}>{Number(d.slice(8))}</span>
            </button>
          );
        })}
      </div>
      {pos && day && <DayCard day={day} pos={pos} pop={pop} accounts={accounts} onClose={done} onEvent={(e) => { close(); onEvent(e); }} onAdd={(d) => { close(); onAdd(d); }} />}
    </section>
  );
}

function Calendars({ accounts }: { accounts: AccountView[] }) {
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const shown = accounts.map((a) => ({ a, cals: a.calendars.filter((c) => c.selected) })).filter((x) => x.cals.length > 0);
  if (!shown.length) return null;
  const flip = (id: string) => setClosed((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  return (
    <section aria-label="My calendars" className="flex flex-col gap-2">
      <div className="flex items-center justify-between"><h2 className="text-xs font-medium text-text-3">My calendars</h2><Link href="/settings" className="text-xs text-text-3 underline-offset-2 hover:text-text hover:underline">Manage</Link></div>
      {shown.map(({ a, cals }) => {
        const open = !closed.has(a.id);
        return (
          <div key={a.id} className="flex flex-col gap-1">
            <button type="button" aria-expanded={open} onClick={() => flip(a.id)} className="press -mx-1 flex items-center gap-1 rounded-control px-1 py-0.5 text-left text-xs text-text-2 hover:bg-hover">
              <Icon name="right" size={12} className={cn("shrink-0 transition-transform duration-150", open && "rotate-90")} />
              <span className="min-w-0 flex-1 truncate">{a.email}</span>
              <span className="mono text-text-3">{cals.length}</span>
            </button>
            {open && cals.map((c) => (
              <p key={c.calId} className="flex items-center gap-2 pl-4 text-sm"><span aria-hidden className="size-3.5 shrink-0 rounded-[4px]" style={{ background: `var(--acc-${a.color})` }} /><span className="truncate">{c.summary}</span></p>
            ))}
          </div>
        );
      })}
    </section>
  );
}
