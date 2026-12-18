"use client";
import { useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { Scroll } from "@/components/ui/Scroll";
import { toast } from "@/components/ui/Toast";
import { api, refresh, useMe, useTasks } from "@/lib/client/api";
import { todayIn } from "@/lib/client/util";
import { parseQuick } from "@/lib/quickadd";
import { TaskCard } from "./TaskCard";
import { TaskDialog, STATUS_LABEL } from "./TaskDialog";
import type { Priority, Status, TaskView } from "@/lib/types";

const COLS: Status[] = ["todo", "doing", "blocked", "done"];
type Filter = "all" | "today" | "week" | "late";

export function TasksView() {
  const { data: me } = useMe();
  const [archived, setArchived] = useState(false);
  const { data, isLoading } = useTasks(archived ? "?archived=1" : "");
  const [q, setQ] = useState("");
  const [quick, setQuick] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [prio, setPrio] = useState<"any" | Priority>("any");
  const [col, setCol] = useState<Status>("todo");
  const [edit, setEdit] = useState<TaskView | null>(null);
  const [open, setOpen] = useState(false);
  const tz = me?.settings.timeZone;
  const today = todayIn(tz);

  const tasks = useMemo(() => {
    const week = new Date(`${today}T00:00`);
    week.setDate(week.getDate() + 7);
    const wk = `${week.getFullYear()}-${String(week.getMonth() + 1).padStart(2, "0")}-${String(week.getDate()).padStart(2, "0")}`;
    return (data?.tasks ?? []).filter((t) => {
      if (q && !`${t.title} ${t.labels.join(" ")}`.toLowerCase().includes(q.toLowerCase())) return false;
      if (prio !== "any" && t.priority !== prio) return false;
      if (filter === "today") return t.due === today;
      if (filter === "week") return !!t.due && t.due >= today && t.due <= wk;
      if (filter === "late") return !!t.due && t.due < today && t.status !== "done";
      return true;
    });
  }, [data, q, filter, prio, today]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!quick.trim()) return;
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
  const openTask = (t: TaskView | null) => { setEdit(t); setOpen(true); };
  const by = (s: Status) => tasks.filter((t) => t.status === s);

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-semibold">Tasks</h1>
        <div className="relative order-last w-full sm:order-none sm:w-56">
          <Icon name="search" size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-3" />
          <Input aria-label="Search tasks" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        <Button variant="primary" onClick={() => openTask(null)}><Icon name="plus" />New task</Button>
      </header>
      <form onSubmit={add}>
        <Input aria-label="Quick add" placeholder="Add a task: Pay rent #home !high 17:30 tomorrow" value={quick} onChange={(e) => setQuick(e.target.value)} />
        <p className="mt-1 text-xs text-text-3">#label, !high or !low, a time like 17:30, then today, tomorrow or a weekday. Press Enter.</p>
      </form>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented<Filter> label="Due" value={filter} onChange={setFilter} className="w-full sm:w-auto" options={[{ value: "all", label: "All" }, { value: "today", label: "Today" }, { value: "week", label: "This week" }, { value: "late", label: "Overdue" }]} />
        <Segmented<"any" | Priority> label="Priority" value={prio} onChange={setPrio} className="w-full sm:w-auto" options={[{ value: "any", label: "Any priority" }, { value: "high", label: "High" }, { value: "normal", label: "Normal" }, { value: "low", label: "Low" }]} />
        <Button variant="ghost" className="ml-auto" onClick={() => setArchived((a) => !a)}><Icon name="archive" />{archived ? "Back to tasks" : "Archive"}</Button>
      </div>
      {archived ? (
        <ArchiveList tasks={tasks} />
      ) : (
        <>
          <Segmented<Status> label="Status" className="md:hidden" value={col} onChange={setCol} options={COLS.map((s) => ({ value: s, label: `${STATUS_LABEL[s]} ${by(s).length}` }))} />
          <div className="grid gap-4 md:grid-cols-4">
            {COLS.map((s) => (
              <section key={s} aria-label={STATUS_LABEL[s]} className={`${col === s ? "" : "hidden"} flex min-h-40 flex-col gap-2 md:flex`}>
                <h2 className="hidden items-center gap-2 px-1 text-sm font-medium md:flex">{STATUS_LABEL[s]}<span className="mono text-xs text-text-3">{by(s).length}</span></h2>
                <Scroll className="md:max-h-[calc(100dvh-20rem)]" innerClass="flex flex-col gap-2 pb-2">
                  <AnimatePresence initial={false}>{by(s).map((t) => <TaskCard key={t._id} t={t} today={today} onOpen={() => openTask(t)} />)}</AnimatePresence>
                  {!isLoading && by(s).length === 0 && <p className="rounded-card bg-hover px-3 py-6 text-center text-sm text-text-3">{s === "todo" ? "Nothing to do. Add a task above." : s === "done" ? "Finished tasks land here." : "Empty"}</p>}
                </Scroll>
              </section>
            ))}
          </div>
        </>
      )}
      <TaskDialog task={edit} open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

function ArchiveList({ tasks }: { tasks: TaskView[] }) {
  if (!tasks.length) return <p className="rounded-card bg-hover px-3 py-8 text-center text-sm text-text-3">No archived tasks.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {tasks.map((t) => (
        <li key={t._id} className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-1">
          <span className="flex-1 text-sm">{t.title}</span>
          <Button onClick={async () => { await api(`/api/tasks/${t._id}/restore`, "POST"); await refresh("/api/tasks"); toast("Task restored"); }}>Restore</Button>
          <Button variant="ghost" className="text-accent-text" onClick={async () => { if (!window.confirm("Delete this task forever? This cannot be undone.")) return; await api(`/api/tasks/${t._id}?hard=1`, "DELETE"); await refresh("/api/tasks"); }}>Delete forever</Button>
        </li>
      ))}
    </ul>
  );
}
