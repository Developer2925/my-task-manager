"use client";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { api, refresh, useEvents, useMe, useTasks, useWork } from "@/lib/client/api";
import { nowHM, todayIn } from "@/lib/client/util";
import { fmtHM, monthOf } from "@/lib/dates";
import { workedMin } from "@/lib/hours";
import { TaskCard } from "./TaskCard";
import { TaskDialog } from "./TaskDialog";
import type { TaskView } from "@/lib/types";

export function TodayView() {
  const { data: me } = useMe();
  const tz = me?.settings.timeZone;
  const today = todayIn(tz);
  const { data: t } = useTasks();
  const { data: ev } = useEvents(today, today, !!me);
  const { data: w } = useWork(monthOf(today));
  const [edit, setEdit] = useState<TaskView | null>(null);
  const [open, setOpen] = useState(false);
  const all = (t?.tasks ?? []).filter((x) => x.status !== "done");
  const late = all.filter((x) => x.due && x.due < today);
  const due = all.filter((x) => x.due === today);
  const doing = all.filter((x) => x.status === "doing" && x.due !== today && !(x.due && x.due < today));
  const day = w?.days.find((d) => d.date === today);
  const label = new Date(`${today}T00:00`).toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" });

  async function clock() {
    const starting = !day?.start;
    const body = { kind: day?.kind === "half" ? "half" : "full", atOffice: day?.atOffice ?? false, visits: day?.visits ?? [], leaveType: day?.leaveType ?? null, start: day?.start ?? nowHM(tz), end: starting ? null : nowHM(tz), breakStart: day?.breakStart ?? null, breakEnd: day?.breakEnd ?? null, note: day?.note ?? "" };
    await api(`/api/work/${today}`, "PUT", body);
    await refresh("/api/work");
    toast(starting ? `Day started at ${body.start}` : `Day ended at ${body.end}`);
  }
  const group = (title: string, list: TaskView[], tone?: string) => list.length > 0 && (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className={`px-1 text-sm font-medium ${tone ?? ""}`}>{title} <span className="mono text-xs text-text-3">{list.length}</span></h2>
      {list.map((x) => <TaskCard key={x._id} t={x} today={today} onOpen={() => { setEdit(x); setOpen(true); }} />)}
    </section>
  );
  const empty = !late.length && !due.length && !doing.length;

  return (
    <div className="mx-auto grid max-w-[1100px] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex flex-col gap-5">
        <header className="flex items-center gap-3"><div className="mr-auto"><h1 className="text-2xl font-semibold">Today</h1><p className="text-sm text-text-3">{label}</p></div><Button variant="primary" onClick={() => { setEdit(null); setOpen(true); }}><Icon name="plus" />New task</Button></header>
        {group("Overdue", late, "text-accent-text")}
        {group("Due today", due)}
        {group("In progress", doing)}
        {empty && <div className="rounded-card bg-hover px-4 py-10 text-center"><p className="font-medium">Nothing due today</p><p className="mt-1 text-sm text-text-2">Add a task, or look at the <Link href="/tasks" className="underline">full board</Link>.</p></div>}
      </div>
      <aside className="flex flex-col gap-4">
        <section className="rounded-card bg-surface p-4 shadow-1" aria-label="Work today">
          <h2 className="text-sm font-medium">Work today</h2>
          <p className="mono mt-2 text-3xl font-medium">{day ? fmtHM(workedMin(day)) : "0:00"}</p>
          <p className="text-xs text-text-3">{day?.start ? `Started ${day.start}${day.end ? `, ended ${day.end}` : ""}` : "Not started"}</p>
          <div className="mt-3 flex gap-2"><Button variant="primary" onClick={clock}>{!day?.start ? "Start day" : !day.end ? "End day" : "Update end"}</Button><Link href="/work" className="press inline-flex h-9 items-center rounded-control px-4 text-sm font-medium hover:bg-hover">Open sheet</Link></div>
        </section>
        <section className="rounded-card bg-surface p-4 shadow-1" aria-label="Schedule today">
          <h2 className="text-sm font-medium">Schedule today</h2>
          {ev?.events.length ? (
            <ul className="mt-2 flex flex-col gap-2">{ev.events.map((e) => { const a = me?.accounts.find((x) => x.id === e.accountId); return <li key={e.id} className="flex gap-2 text-sm"><span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: e.colorId ? `var(--ev-${e.colorId})` : `var(--acc-${a?.color ?? 1})` }} /><span className="min-w-0"><span className="block truncate">{e.title}</span><span className="mono text-xs text-text-3">{e.allDay ? "All day" : `${e.start.slice(11, 16)}-${e.end.slice(11, 16)}`}</span></span></li>; })}</ul>
          ) : <p className="mt-2 text-sm text-text-3">No events today.</p>}
        </section>
      </aside>
      <TaskDialog task={edit} open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
