"use client";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { api, refresh, useEvents, useMe, useTasks, useWork } from "@/lib/client/api";
import { cn, nowHM, todayIn } from "@/lib/client/util";
import { addDays } from "date-fns";
import { fmtHM, monthOf, parseYmd, ymd } from "@/lib/dates";
import { breakStep, liveEnd, workedMin } from "@/lib/hours";
import { useMedia } from "@/lib/client/useMedia";
import { parseQuick } from "@/lib/quickadd";
import { TaskDialog } from "./TaskDialog";
import { useCompleter } from "./Completion";
import { reasonLabel } from "@/lib/completion";
import { isHex } from "@/lib/palette";
import type { EventView, Status, TaskView } from "@/lib/types";
import { TodaySkeleton } from "@/components/skeleton/TodaySkeleton";

const NEXT: Record<Status, Status> = { todo: "doing", doing: "done", blocked: "doing", done: "todo" };
const short = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

function Row({ t, today, onOpen, onDone }: { t: TaskView; today: string; onOpen: () => void; onDone: (t: TaskView) => void }) {
  const late = !!t.due && t.due < today && t.status !== "done";
  const when = t.due && t.due !== today ? short(t.due) : t.dueTime ?? "";
  async function advance() {
    if (NEXT[t.status] === "done") return onDone(t);
    await api(`/api/tasks/${t._id}`, "PATCH", { status: NEXT[t.status] });
    await refresh("/api/tasks");
  }
  return (
    <li className="flex h-11 items-center gap-3 px-4">
      <button type="button" onClick={advance} aria-label={`Mark ${t.title} as ${NEXT[t.status]}`} className="press flex shrink-0 text-text-2">
        <Icon name={t.status === "done" ? "st-done" : t.status === "doing" ? "st-doing" : "st-todo"} size={16} />
      </button>
      <button type="button" onClick={onOpen} className={cn("min-w-0 flex-1 truncate text-left text-sm", t.status === "done" ? "text-text-3" : "text-text")}>{t.title}</button>
      {t.status === "done" && t.completion != null && t.completion < 100 && <span className="mono shrink-0 text-xs text-text-2" title={reasonLabel(t.reason)}>{t.completion}%</span>}
      <span className={cn("mono shrink-0 text-xs", late ? "text-accent-text" : "text-text-2")}>{when}</span>
      {t.labels[0] && <span className="shrink-0 rounded-full bg-hover px-2 py-1 text-xs leading-4 font-medium text-text-2">{t.labels[0]}</span>}
      {t.color && <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--ev-${t.color})` }} />}
    </li>
  );
}

function EventLine({ e, me, day }: { e: EventView; me: ReturnType<typeof useMe>["data"]; day?: string }) {
  const a = me?.accounts.find((x) => x.id === e.accountId);
  return (
    <div className="flex items-center gap-3">
      <span className="mono w-14 shrink-0 text-xs text-text-2">{day ?? (e.timeUnset === "all" ? "No time" : e.allDay ? "All day" : e.start.slice(11, 16))}</span>
      <span className="size-2 shrink-0 rounded-full" style={{ background: isHex(e.colorId) ? e.colorId : e.colorId ? `var(--ev-${e.colorId})` : `var(--acc-${a?.color ?? 1})` }} />
      <span className={`min-w-0 flex-1 truncate text-sm ${e.cancelled ? "text-text-3 line-through" : e.done ? "text-text-3" : ""}`}>{e.done && <Icon name="check" size={12} className="mr-0.5 inline align-[-1px]" />}{e.title}</span>
      {day && !e.allDay && <span className="mono shrink-0 text-xs text-text-3">{e.start.slice(11, 16)}</span>}
    </div>
  );
}

export function TodayView() {
  const { data: me } = useMe();
  const tz = me?.settings.timeZone;
  const today = todayIn(tz);
  const { data: t } = useTasks();
  const { data: ev } = useEvents(today, ymd(addDays(parseYmd(today), 7)), !!me);
  const { data: w } = useWork(monthOf(today));
  const { node: completer, complete } = useCompleter();
  const [edit, setEdit] = useState<TaskView | null>(null);
  const [open, setOpen] = useState(false);
  const [quick, setQuick] = useState("");
  const wide = useMedia("(min-width: 768px)");
  const tasks = t?.tasks ?? [];
  const live = tasks.filter((x) => x.status !== "done");
  const late = live.filter((x) => x.due && x.due < today);
  const due = live.filter((x) => x.due === today);
  const doneToday = tasks.filter((x) => x.status === "done" && x.due === today);
  const upcoming = live.filter((x) => x.due && x.due > today);
  const day = w?.days.find((d) => d.date === today);
  const label = new Date(`${today}T00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const target = me?.settings.targetDailyMin ?? 480;
  const now = nowHM(tz);
  const worked = day?.start ? workedMin(liveEnd(day, now)) : 0;
  const left = Math.max(0, target - worked);
  const evs = ev?.events ?? [];
  const todayEvents = evs.filter((e) => e.start.slice(0, 10) <= today);
  const nextEvents = evs.filter((e) => e.start.slice(0, 10) > today).slice(0, 5);
  // This week, Monday-first or Sunday-first as set. Months other than the loaded two show as empty (they are future days).
  const weekStart = me?.settings.weekStart ?? 1;
  const first = addDays(parseYmd(today), -((parseYmd(today).getDay() - weekStart + 7) % 7));
  const byDate = new Map([...(w?.prevDays ?? []), ...(w?.days ?? [])].map((d) => [d.date, d]));
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = ymd(addDays(first, i));
    const d = byDate.get(date);
    const min = d?.start ? workedMin(date === today ? liveEnd(d, now) : { ...d, end: d.end ?? d.start }) : 0;
    return { date, min, dow: parseYmd(date).toLocaleDateString("en-GB", { weekday: "narrow" }), office: !!d?.atOffice };
  });
  const weekMin = week.reduce((a, d) => a + d.min, 0);
  const weekMax = Math.max(target, ...week.map((d) => d.min));
  const openToday = due.length;
  const stats = [
    { label: "Due today", value: String(openToday), sub: doneToday.length ? `${doneToday.length} done today` : "nothing done yet", tone: "" },
    { label: "Overdue", value: String(late.length), sub: late.length ? "past their date" : "all caught up", tone: late.length ? "text-accent-text" : "" },
    { label: "Worked today", value: fmtHM(worked), sub: day?.start ? `of ${fmtHM(target)}, since ${day.start}` : "not clocked in", tone: "" },
    { label: "This week", value: fmtHM(weekMin), sub: `${week.filter((d) => d.min > 0).length} days worked`, tone: "" },
  ];

  async function clock() {
    const starting = !day?.start;
    const body = { kind: day?.kind === "half" ? "half" : "full", atOffice: day?.atOffice ?? false, visits: day?.visits ?? [], leaveType: day?.leaveType ?? null, start: day?.start ?? now, end: starting ? null : now, breakStart: day?.breakStart ?? null, breakEnd: day?.breakStart && !day.breakEnd && !starting ? now : day?.breakEnd ?? null, note: day?.note ?? "" };
    await api(`/api/work/${today}`, "PUT", body);
    await refresh("/api/work");
    toast(starting ? `Day started at ${body.start}` : `Day ended at ${body.end}`);
  }
  const brk = day ? breakStep(day, now) : null;
  async function toggleBreak() {
    if (!day || !brk) return;
    await api(`/api/work/${today}`, "PUT", { kind: day.kind === "half" ? "half" : "full", atOffice: day.atOffice, visits: day.visits, leaveType: day.leaveType ?? null, start: day.start, end: null, breakStart: brk.breakStart, breakEnd: brk.breakEnd, note: day.note });
    await refresh("/api/work");
    toast(brk.msg);
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    const p = parseQuick(quick, new Date(`${today}T00:00`));
    if (!p.title) return;
    try {
      await api("/api/tasks", "POST", { title: p.title, labels: p.labels, priority: p.priority, due: p.due, dueTime: p.due ? p.dueTime : null });
      setQuick("");
      await refresh("/api/tasks");
    } catch (er) {
      toast((er as Error).message);
    }
  }
  const openTask = (x: TaskView | null) => { setEdit(x); setOpen(true); };
  const group = (title: string, list: TaskView[], tone = "text-text") => list.length > 0 && (
    <section aria-label={title}>
      <h2 className="flex items-center gap-2 px-4 pt-3 pb-2 text-sm font-medium"><span className={tone}>{title}</span><span className="mono text-xs font-normal text-text-3">{list.length}</span></h2>
      <ul>{list.map((x) => <Row key={x._id} t={x} today={today} onOpen={() => openTask(x)} onDone={complete} />)}</ul>
    </section>
  );
  const empty = !late.length && !due.length && !doneToday.length && !upcoming.length;

  if (!me || !t) return <TodaySkeleton />;
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4 lg:h-[calc(100dvh-48px)]">
      <header className="page-head flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-end gap-x-4"><h1 className="text-2xl leading-[30px] font-semibold">Today</h1><p className="text-sm text-text-2">{label}</p></div>
        <Button variant="primary" onClick={() => openTask(null)}>New task</Button>
      </header>
      <form onSubmit={add} className="flex h-11 items-center gap-3 rounded-card border border-edge bg-surface pr-3 pl-4">
        <Icon name="plus" size={16} className="shrink-0 text-text-2" />
        <input aria-label="Quick add" value={quick} onChange={(e) => setQuick(e.target.value)} placeholder={wide ? "Add a task: Call clinic tomorrow 15:00 #work !high" : "Add a task"} className="min-w-0 flex-1 bg-transparent text-sm text-text outline-none! placeholder:text-text-3" />
      </form>
      <dl className="grid grid-cols-2 overflow-hidden rounded-card bg-surface shadow-1 lg:grid-cols-4">
        {stats.map((x, i) => <div key={x.label} className={cn("flex flex-col gap-1 p-4", i % 2 === 1 && "border-l border-hairline lg:border-l", i > 1 && "border-t border-hairline lg:border-t-0", i > 0 && "lg:border-l lg:border-hairline")}><dt className="text-xs leading-4 text-text-2">{x.label}</dt><dd className={cn("mono text-[30px] leading-9 font-semibold", x.tone)}>{x.value}</dd><dd className="text-xs leading-4 text-text-2">{x.sub}</dd></div>)}
      </dl>
      <div className="grid items-start gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[minmax(0,1fr)] lg:items-stretch">
        <div className="no-native-scroll -m-2 min-w-0 p-2 lg:h-full lg:overflow-y-auto">
        <div className="overflow-hidden rounded-card bg-surface pb-2 shadow-1">
          {group("Overdue", late, "text-accent-text")}
          {group("Due today", due)}
          {group("Done today", doneToday)}
          {group("Upcoming", upcoming)}
          {empty && <div className="px-4 py-10 text-center"><p className="font-medium">Nothing due today</p><p className="mt-1 text-sm text-text-2">Add a task above, or look at the <Link href="/tasks" className="underline">full board</Link>.</p></div>}
        </div>
        </div>
        <aside className="no-native-scroll -m-2 flex min-w-0 flex-col gap-4 p-2 lg:h-full lg:overflow-y-auto lg:[&>*]:shrink-0">
          <section className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-1" aria-label="Work today">
            <div className="flex items-center justify-between"><h2 className="text-sm font-medium">Work today</h2><p className="text-xs text-text-2">{day ? `${day.kind === "half" ? "Half day" : day.kind === "leave" ? "Leave" : "Full day"}${day.atOffice ? ", at office" : ""}` : "Not started"}</p></div>
            <div className="flex items-end gap-2"><p className="mono text-[30px] leading-9 font-semibold">{fmtHM(worked)}</p><p className="text-xs leading-4 text-text-2">{day?.start ? `${day.end ? "worked" : "worked, since"} ${day.start}` : "worked"}</p></div>
            <div className="h-1.5 overflow-hidden rounded-full bg-hover" role="progressbar" aria-label="Progress to daily target" aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(worked, target)}><div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${Math.min(100, (worked / target) * 100)}%` }} /></div>
            <p className="text-xs leading-4 text-text-2">{left > 0 ? `${fmtHM(left)} to reach the ${fmtHM(target)} target` : "Target reached"}</p>
            <div className="flex flex-wrap gap-2"><Button variant="primary" onClick={clock}>{!day?.start ? "Clock in" : !day.end ? "Clock out" : "Update end"}</Button>{brk && <Button onClick={toggleBreak}>{day?.breakStart ? "End break" : "Start break"}</Button>}<Link href="/work" className="press inline-flex h-9 items-center rounded-control border border-edge bg-surface px-4 text-sm font-medium hover:bg-hover">Edit day</Link></div>
          </section>
          <section className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-1" aria-label="This week">
            <div className="flex items-center justify-between"><h2 className="text-sm font-medium">This week</h2><p className="mono text-xs text-text-2">{fmtHM(weekMin)}</p></div>
            <div className="flex h-28 items-stretch gap-2">
              {week.map((d) => (
                <div key={d.date} className="group/bar flex min-w-0 flex-1 flex-col items-center gap-1" aria-label={`${short(d.date)}, ${fmtHM(d.min)}${d.office ? ", at office" : ""}`}>
                  {/* Hours show on every bar on small screens, on hover from md up. */}
                  <span className="mono text-xs leading-4 text-text-2 md:opacity-0 md:transition-opacity md:group-hover/bar:opacity-100" aria-hidden>{d.min ? fmtHM(d.min) : ""}</span>
                  <div className="flex min-h-0 w-full flex-1 items-end"><div className={cn("w-full rounded-control", d.date === today ? "bg-accent" : d.min ? "bg-ink" : "bg-hover")} style={{ height: `${Math.max(d.min ? 6 : 4, (d.min / weekMax) * 100)}%` }} /></div>
                  <span className={cn("text-xs leading-4", d.date === today ? "font-medium text-text" : "text-text-3")}>{d.dow}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-1" aria-label="Schedule">
            <h2 className="text-sm font-medium">Schedule today</h2>
            {todayEvents.length ? todayEvents.map((e) => <EventLine key={e.id} e={e} me={me} />) : <p className="text-sm text-text-3">No events today.</p>}
            {nextEvents.length > 0 && (
              <>
                <h3 className="pt-1 text-xs leading-4 font-medium text-text-2">Coming up</h3>
                {nextEvents.map((e) => <EventLine key={e.id} e={e} me={me} day={short(e.start.slice(0, 10))} />)}
              </>
            )}
          </section>
        </aside>
      </div>
      <TaskDialog task={edit} open={open} onClose={() => setOpen(false)} />
      {completer}
    </div>
  );
}
