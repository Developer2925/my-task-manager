"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { ColorPicker } from "@/components/ui/ColorPicker";
import { chipStyle } from "@/lib/palette";
import { cn, uid } from "@/lib/client/util";
import { useMedia } from "@/lib/client/useMedia";
import { DesktopWindow, WorkSheet, type Tab } from "./DesktopDemo";

// Everything here is local state. No API calls, nothing is saved, no account needed.

type Status = "todo" | "doing" | "done";
type DemoTask = { id: string; title: string; status: Status; color: string | null; due?: string };
type DemoEvent = { id: string; title: string; from: string; to: string; color: string | null; acc: number };

const NEXT: Record<Status, Status> = { todo: "doing", doing: "done", done: "todo" };
const LABEL: Record<Status, string> = { todo: "To do", doing: "Doing", done: "Done" };
const ICON = { todo: "st-todo", doing: "st-doing", done: "st-done" } as const;
const TONE: Record<Status, string> = { todo: "text-todo", doing: "text-doing", done: "text-done" };

const TASKS0: DemoTask[] = [
  { id: "a", title: "Reply to Nakamura Lab about crowns", status: "doing", color: "11", due: "Today 16:00" },
  { id: "b", title: "Send December shift sheet", status: "todo", color: null, due: "Today" },
  { id: "c", title: "Order gloves and masks for both clinics", status: "todo", color: "2" },
  { id: "d", title: "Renew parking pass", status: "todo", color: null, due: "Overdue Dec 16" },
  { id: "e", title: "Reconcile November insurance claims", status: "done", color: null },
];
const EVENTS0: DemoEvent[] = [
  { id: "e1", title: "Staff meeting", from: "2026-12-08", to: "2026-12-08", color: null, acc: 1 },
  { id: "e2", title: "Lab visit", from: "2026-12-15", to: "2026-12-16", color: null, acc: 2 },
  { id: "e3", title: "Year-end close", from: "2026-12-28", to: "2026-12-30", color: "5", acc: 3 },
];
const TODAY = "2026-12-18";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s: string) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const GRID = Array.from({ length: 42 }, (_, i) => iso(new Date(2026, 10, 30 + i)));
const short = (d: string) => parse(d).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });

export function Demo() {
  const wide = useMedia("(min-width: 768px)");
  const [tab, setTab] = useState<Tab>("work");
  const [tasks, setTasks] = useState(TASKS0);
  const [events, setEvents] = useState(EVENTS0);
  const [range, setRange] = useState<{ from: string; to: string | null } | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");

  const panes = (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={tab} className={wide ? "h-full" : undefined} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}>
        {tab === "today" && <Page wide={wide} title="Today"><TodayPane tasks={tasks} setTasks={setTasks} /></Page>}
        {tab === "tasks" && <Page wide={wide} title="Tasks"><TasksPane tasks={tasks} setTasks={setTasks} /></Page>}
        {tab === "calendar" && (
          <Page wide={wide} title="Calendar">
            <CalendarPane events={events} range={range} setRange={setRange} color={color} setColor={setColor} title={title} setTitle={setTitle} note={note}
              addEvent={() => {
                if (!range) return;
                const to = range.to ?? range.from;
                const [a, b] = range.from <= to ? [range.from, to] : [to, range.from];
                setEvents((e) => [...e, { id: uid(), title: title.trim() || "New event", from: a, to: b, color, acc: 1 }]);
                setNote("Event added to the grid");
                setRange(null); setTitle("");
              }}
              addTask={() => {
                if (!range) return;
                const to = range.to ?? range.from;
                const end = range.from <= to ? to : range.from;
                setTasks((t) => [{ id: uid(), title: title.trim() || "New task", status: "todo", color, due: `Due ${short(end)}` }, ...t]);
                setNote("Task added. Open the Tasks tab to see it");
                setRange(null); setTitle("");
              }}
            />
          </Page>
        )}
        {tab === "work" && (wide ? <WorkSheet /> : <WorkPane />)}
      </motion.div>
    </AnimatePresence>
  );

  return (
    <MotionConfig reducedMotion="user">
      {wide ? (
        <DesktopWindow tab={tab} setTab={setTab}>{panes}</DesktopWindow>
      ) : (
        <div className="overflow-hidden bg-surface">
          <div className="flex flex-col gap-2 px-3 py-3">
            <Segmented<Tab> label="Preview page" value={tab} onChange={setTab} options={[{ value: "tasks", label: "Tasks" }, { value: "calendar", label: "Calendar" }, { value: "work", label: "Work" }]} />
            <p className="flex items-center gap-2 px-1 text-xs text-text-3">
              <span className="size-2 rounded-full bg-accent" aria-hidden />
              Interactive. Click anything, nothing is saved
            </p>
          </div>
          <div className="min-h-[460px] bg-page/60 p-3">{panes}</div>
        </div>
      )}
    </MotionConfig>
  );
}

/** On the laptop screen each page gets the app's own title row; on the phone the panes stand alone. */
function Page({ wide, title, children }: { wide: boolean; title: string; children: React.ReactNode }) {
  if (!wide) return <>{children}</>;
  return (
    <div className="h-full overflow-y-auto px-8 pt-6 pb-6 no-scrollbar">
      <h2 className="mb-4 text-2xl font-semibold tracking-[-0.02em]">{title}</h2>
      {children}
    </div>
  );
}

function TasksPane({ tasks, setTasks }: { tasks: DemoTask[]; setTasks: React.Dispatch<React.SetStateAction<DemoTask[]>> }) {
  const [draft, setDraft] = useState("");
  const count = (s: Status) => tasks.filter((t) => t.status === s).length;
  return (
    <div className="mx-auto max-w-2xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const v = draft.trim();
          if (!v) return;
          setTasks((t) => [{ id: uid(), title: v, status: "todo", color: null }, ...t]);
          setDraft("");
        }}
        className="flex gap-2"
      >
        <label className="sr-only" htmlFor="demo-add">Add a task</label>
        <input id="demo-add" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a task, press Enter" maxLength={80} className="h-10 min-w-0 flex-1 rounded-control bg-surface px-3 text-sm shadow-1 outline-none placeholder:text-text-3 focus-visible:outline-2" />
        <Button variant="primary" type="submit" className="h-10"><Icon name="plus" />Add</Button>
      </form>
      <p className="mt-4 flex gap-4 px-1 text-xs text-text-2">
        {(["todo", "doing", "done"] as const).map((s) => (
          <span key={s}>{LABEL[s]} <span className="mono text-text-3">{count(s)}</span></span>
        ))}
      </p>
      <ul className="mt-2 flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {tasks.map((t) => (
            <TaskItem key={t.id} t={t} setTasks={setTasks} />
          ))}
        </AnimatePresence>
      </ul>
      {tasks.length === 0 && <p className="mt-6 text-center text-sm text-text-3">All clear. Add a task above.</p>}
    </div>
  );
}

function TaskItem({ t, setTasks }: { t: DemoTask; setTasks: React.Dispatch<React.SetStateAction<DemoTask[]>> }) {
  return (
<motion.li layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ type: "spring", duration: 0.35, bounce: 0.1 }} className="flex items-start gap-3 rounded-card bg-surface px-4 py-3 shadow-1">
              <button type="button" onClick={() => setTasks((all) => all.map((x) => (x.id === t.id ? { ...x, status: NEXT[x.status] } : x)))} aria-label={`${LABEL[t.status]}. Move to ${LABEL[NEXT[t.status]]}`} title={`Move to ${LABEL[NEXT[t.status]]}`} className={cn("press mt-0.5 shrink-0", TONE[t.status])}>
                <Icon name={ICON[t.status]} size={18} />
              </button>
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm", t.status === "done" && "text-text-3 line-through")}>{t.title}</p>
                <p className="mt-0.5 flex items-center gap-2 text-xs text-text-3">
                  <span>{LABEL[t.status]}</span>
                  {t.due && <span className={t.due.startsWith("Overdue") ? "text-accent-text" : ""}>{t.due}</span>}
                  {t.color && <span className="size-2 rounded-full" style={{ background: `var(--ev-${t.color})` }} aria-label="Task colour" />}
                </p>
              </div>
              <button type="button" onClick={() => setTasks((all) => all.filter((x) => x.id !== t.id))} aria-label={`Delete ${t.title}`} className="press -mr-1 flex size-7 shrink-0 items-center justify-center rounded-control text-text-3 hover:bg-hover hover:text-text">
                <Icon name="x" size={14} />
              </button>
            </motion.li>
  );
}

function TodayPane({ tasks, setTasks }: { tasks: DemoTask[]; setTasks: React.Dispatch<React.SetStateAction<DemoTask[]>> }) {
  const open = tasks.filter((t) => t.status !== "done");
  const overdue = open.filter((t) => t.due?.startsWith("Overdue"));
  const today = open.filter((t) => t.due?.startsWith("Today"));
  const done = tasks.filter((t) => t.status === "done");
  const group = (label: string, list: DemoTask[], tone?: string) => (
    <section aria-label={label}>
      <h3 className={cn("mb-2 px-1 text-xs font-medium", tone ?? "text-text-2")}>{label} <span className="mono text-text-3">{list.length}</span></h3>
      <ul className="flex flex-col gap-2">
        <AnimatePresence initial={false}>{list.map((t) => <TaskItem key={t.id} t={t} setTasks={setTasks} />)}</AnimatePresence>
      </ul>
    </section>
  );
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <p className="px-1 text-sm text-text-2">Friday, December 18</p>
      {overdue.length > 0 && group("Overdue", overdue, "text-accent-text")}
      {group("Due today", today)}
      {done.length > 0 && group("Done", done)}
      {overdue.length + today.length === 0 && <p className="text-center text-sm text-text-3">Nothing due. Enjoy the quiet.</p>}
    </div>
  );
}

function CalendarPane(p: {
  events: DemoEvent[]; range: { from: string; to: string | null } | null; setRange: React.Dispatch<React.SetStateAction<{ from: string; to: string | null } | null>>;
  color: string | null; setColor: (c: string | null) => void; title: string; setTitle: (s: string) => void; note: string; addEvent: () => void; addTask: () => void;
}) {
  const { range, setRange } = p;
  const lo = range ? (range.to && range.to < range.from ? range.to : range.from) : "";
  const hi = range ? (range.to && range.to > range.from ? range.to : range.from) : "";
  const span = range ? Math.round((parse(hi).getTime() - parse(lo).getTime()) / 86400000) + 1 : 0;
  const pick = (d: string) => setRange((r) => (!r || r.to ? { from: d, to: null } : { from: r.from, to: d }));
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!range) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setRange(null);
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [range, setRange]);
  const byDay = useMemo(() => {
    const m = new Map<string, DemoEvent[]>();
    for (const d of GRID) m.set(d, p.events.filter((e) => d >= e.from && d <= e.to));
    return m;
  }, [p.events]);

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between px-1">
        <h3 className="text-base font-medium">December 2026</h3>
        <p className="text-xs text-text-3">Click a from date, then a to date</p>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-card bg-hairline shadow-1">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => (
          <div key={w} className="bg-surface py-1.5 text-center text-xs text-text-3">{w}</div>
        ))}
        {GRID.map((d, i) => {
          const dim = !d.startsWith("2026-12");
          const on = !!range && d >= lo && d <= hi;
          const evs = byDay.get(d) ?? [];
          return (
            <button key={d} type="button" onClick={() => { pick(d); }} aria-pressed={on} aria-label={`Select ${short(d)}`} className={cn("press flex min-h-14 flex-col items-stretch gap-0.5 p-1 text-left sm:min-h-[4.5rem]", on ? "bg-accent-tint" : dim ? "bg-page" : "bg-surface")}>
              <span className={cn("mono flex size-6 items-center justify-center self-start rounded-full text-xs", d === TODAY ? "bg-accent text-white" : dim ? "text-text-3" : "", (d === lo || d === hi) && on && d !== TODAY && "ring-2 ring-accent")}>{+d.slice(8)}</span>
              {evs.slice(0, 2).map((e) => (
                <span key={e.id} className="truncate rounded-sm px-1 text-[11px] leading-4 font-medium" style={chipStyle(e.color, e.acc)}>
                  {d === e.from || i % 7 === 0 ? e.title : "\u00a0"}
                </span>
              ))}
            </button>
          );
        })}
      </div>
      <div className="mt-3 min-h-28">
        {range ? (
          <div role="region" aria-label="Selected dates" className="flex flex-col gap-3 rounded-card bg-surface p-3 shadow-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-auto text-sm"><span className="font-medium">{range.to && range.to !== range.from ? `${short(lo)} to ${short(hi)}` : short(lo)}</span> <span className="text-text-3">{range.to ? `${span} ${span === 1 ? "day" : "days"}` : "Click another date to make a range"}</span></p>
              <input ref={ref} value={p.title} onChange={(e) => p.setTitle(e.target.value)} maxLength={40} placeholder="Title" aria-label="Title" className="h-9 w-36 rounded-control bg-hover px-3 text-sm outline-none placeholder:text-text-3 focus-visible:outline-2" />
              <Button variant="primary" onClick={p.addEvent}><Icon name="calendar" />New event</Button>
              <Button onClick={p.addTask}><Icon name="tasks" />New task</Button>
              <Button variant="ghost" onClick={() => setRange(null)}>Clear</Button>
            </div>
            <ColorPicker label="Colour" value={p.color} onChange={p.setColor} defaultColor={1} />
          </div>
        ) : (
          <p className="px-1 text-xs text-text-3" role="status">{p.note || "Pick dates to add an event or a task. Without a colour, the account colour is used."}</p>
        )}
      </div>
    </div>
  );
}

type Kind = "full" | "half" | "halfleave" | "leave" | "off";
const KIND: Record<Kind, { label: string; work: number; leave: number }> = {
  full: { label: "Full day", work: 480, leave: 0 },
  half: { label: "Half day", work: 240, leave: 0 },
  halfleave: { label: "Half + leave", work: 240, leave: 240 },
  leave: { label: "Paid leave", work: 0, leave: 480 },
  off: { label: "Off", work: 0, leave: 0 },
};
const ORDER: Kind[] = ["full", "half", "halfleave", "leave", "off"];
const fmt = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
const DAYS = ["Mon 14", "Tue 15", "Wed 16", "Thu 17", "Fri 18"];

function WorkPane() {
  const [k, setK] = useState<Kind[]>(["full", "full", "halfleave", "full", "full"]);
  const work = k.reduce((a, x) => a + KIND[x].work, 0);
  const leave = k.reduce((a, x) => a + KIND[x].leave, 0);
  const diff = work + leave - 2400;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Stat label="Worked" value={fmt(work)} />
        <Stat label="Paid leave" value={fmt(leave)} />
        <Stat label="Vs 40:00 target" value={`${diff >= 0 ? "+" : "-"}${fmt(Math.abs(diff))}`} tone={diff < 0 ? "text-accent-text" : "text-done"} />
      </div>
      <p className="mt-5 px-1 text-xs text-text-3">Click a day to change it: full, half, half with leave, leave, off</p>
      <ul className="mt-2 grid grid-cols-5 gap-2">
        {DAYS.map((d, i) => {
          const x = KIND[k[i]];
          return (
            <li key={d}>
              <button type="button" onClick={() => setK((a) => a.map((v, j) => (j === i ? ORDER[(ORDER.indexOf(v) + 1) % ORDER.length] : v)))} aria-label={`${d}: ${x.label}. Change`} className="press flex h-full w-full flex-col gap-2 rounded-card bg-surface p-2 text-left shadow-1 sm:p-3">
                <span className="text-xs whitespace-nowrap text-text-3">{d}</span>
                <span className="flex h-24 items-end gap-1" aria-hidden>
                  <motion.span className="w-full rounded-sm bg-ink" animate={{ height: `${(x.work / 480) * 100}%` }} transition={{ type: "spring", duration: 0.35, bounce: 0.1 }} />
                  {x.leave > 0 && <motion.span className="w-full rounded-sm bg-doing" initial={false} animate={{ height: `${(x.leave / 480) * 100}%` }} transition={{ type: "spring", duration: 0.35, bounce: 0.1 }} />}
                </span>
                <span className="text-xs font-medium sm:text-sm">{x.label}</span>
                <span className="mono text-xs text-text-2">{fmt(x.work)}{x.leave ? ` + ${fmt(x.leave)}` : ""}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 flex items-center gap-4 px-1 text-xs text-text-3">
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-ink" />Worked</span>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-doing" />Official leave, paid</span>
      </p>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-card bg-surface px-3 py-3 shadow-1 sm:px-4">
      <p className="text-xs text-text-3">{label}</p>
      <p className={cn("mono mt-1 text-lg sm:text-2xl", tone)}>{value}</p>
    </div>
  );
}
