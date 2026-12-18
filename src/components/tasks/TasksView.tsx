"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { Button, IconButton } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { Scroll } from "@/components/ui/Scroll";
import { toast } from "@/components/ui/Toast";
import { api, refresh, useMe, useTasks } from "@/lib/client/api";
import { cn, todayIn } from "@/lib/client/util";
import { useMedia } from "@/lib/client/useMedia";
import { parseQuick } from "@/lib/quickadd";
import { Dropdown } from "@/components/ui/Dropdown";
import { TaskCard } from "./TaskCard";
import { useCompleter } from "./Completion";
import { TaskDialog, STATUS_LABEL } from "./TaskDialog";
import type { Priority, Status, TaskView } from "@/lib/types";

const COLS: Status[] = ["todo", "doing", "blocked", "done"];
type Filter = "all" | "today" | "week" | "late";

const BADGE: Record<Status, string> = { todo: "bg-hover text-text-2", doing: "bg-doing-t text-doing", blocked: "bg-blocked-t text-blocked", done: "bg-done-t text-done" };
const ICON = { todo: "st-todo", doing: "st-doing", blocked: "st-blocked", done: "st-done" } as const;
const pick = "press h-9 rounded-control border border-edge bg-surface px-4 text-sm font-medium text-text hover:bg-hover pointer-coarse:h-11";

export function TasksView({ startArchived = false }: { startArchived?: boolean }) {
  const { data: me } = useMe();
  const archived = startArchived;
  const { data, isLoading } = useTasks(archived ? "?archived=1" : "");
  const [q, setQ] = useState("");
  const [quick, setQuick] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [prio, setPrio] = useState<"any" | Priority>("any");
  const [label, setLabel] = useState("all");
  const [sort, setSort] = useState<"manual" | "due">("manual");
  const [col, setCol] = useState<Status>("todo");
  const { node: completer, complete } = useCompleter();
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<Status | null>(null);
  const [newIn, setNewIn] = useState<Status | undefined>();
  const [edit, setEdit] = useState<TaskView | null>(null);
  const [open, setOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const wide = useMedia("(min-width: 768px)");
  const [tools, setTools] = useState(false);
  const tz = me?.settings.timeZone;
  const today = todayIn(tz);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); search.current?.focus(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const all = useMemo(() => data?.tasks ?? [], [data]);
  const labels = useMemo(() => [...new Set(all.flatMap((t) => t.labels))].sort(), [all]);
  const lateCount = all.filter((t) => !!t.due && t.due < today && t.status !== "done").length;
  const tasks = useMemo(() => {
    const week = new Date(`${today}T00:00`);
    week.setDate(week.getDate() + 7);
    const wk = `${week.getFullYear()}-${String(week.getMonth() + 1).padStart(2, "0")}-${String(week.getDate()).padStart(2, "0")}`;
    const out = all.filter((t) => {
      if (q && !`${t.title} ${t.labels.join(" ")}`.toLowerCase().includes(q.toLowerCase())) return false;
      if (prio !== "any" && t.priority !== prio) return false;
      if (label !== "all" && !t.labels.includes(label)) return false;
      if (filter === "today") return t.due === today;
      if (filter === "week") return !!t.due && t.due >= today && t.due <= wk;
      if (filter === "late") return !!t.due && t.due < today && t.status !== "done";
      return true;
    });
    return sort === "due" ? [...out].sort((a, b) => (a.due ?? "9") .localeCompare(b.due ?? "9") || (a.dueTime ?? "").localeCompare(b.dueTime ?? "")) : out;
  }, [all, q, filter, prio, label, sort, today]);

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
  const openTask = (t: TaskView | null, status?: Status) => { setEdit(t); setNewIn(status); setOpen(true); };
  // Dropping on Done asks for completion first; any other column just changes status.
  async function drop(s: Status) {
    const t = all.find((x) => x._id === drag);
    setDrag(null);
    setOver(null);
    if (!t || t.status === s) return;
    if (s === "done") return complete(t);
    try {
      await api(`/api/tasks/${t._id}`, "PATCH", { status: s });
      await refresh("/api/tasks");
    } catch (e) {
      toast((e as Error).message);
    }
  }
  const by = (s: Status) => tasks.filter((t) => t.status === s);

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <header className="page-head flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl leading-[30px] font-semibold">{archived ? "Archive" : "Tasks"}</h1>
        <div className="flex items-center gap-2">
          <div className="relative hidden h-9 w-[220px] items-center gap-2 rounded-control border border-edge bg-surface px-3 md:flex">
            <Icon name="search" size={16} className="shrink-0 text-text-2" />
            <input ref={search} aria-label="Search tasks" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-3" />
            <kbd className="mono rounded-control bg-hover px-2 py-1 text-xs leading-4 text-text-2">⌘K</kbd>
          </div>
          <IconButton label="Search and filter" aria-expanded={tools} className="md:hidden" onClick={() => setTools((v) => !v)}><Icon name="search" /></IconButton>
          {archived ? <Link href="/tasks" className={cn(pick, "inline-flex items-center")}>Back to tasks</Link> : <Button variant="primary" className="max-md:hidden" onClick={() => openTask(null)}>New task</Button>}
        </div>
      </header>
      {!archived && (
        <form onSubmit={add} className="flex h-11 items-center gap-3 rounded-card border border-edge bg-surface pr-3 pl-4">
          <Icon name="plus" size={16} className="shrink-0 text-text-2" />
          <input aria-label="Quick add" placeholder={wide ? "Add a task: Call clinic tomorrow 15:00 #work !high" : "Add a task"} value={quick} onChange={(e) => setQuick(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-3" />
          <kbd className="mono hidden rounded-control bg-hover px-2 py-1 text-xs leading-4 text-text-2 md:block">Enter</kbd>
        </form>
      )}
      {archived ? (
        <ArchiveList tasks={tasks} />
      ) : (
        <>
          <Segmented<Status> label="Status" className="md:hidden" value={col} onChange={setCol} options={COLS.map((s) => ({ value: s, label: `${STATUS_LABEL[s]} ${by(s).length}` }))} />
          <div className={cn("flex-wrap items-center justify-between gap-3 md:flex", tools ? "flex flex-col items-stretch" : "hidden")}>
            <input aria-label="Search tasks" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} className="h-11 rounded-control border border-edge bg-surface px-3 text-sm md:hidden" />
            <Segmented<Filter> label="Due" value={filter} onChange={setFilter} className="w-full sm:w-auto" options={[{ value: "all", label: "All" }, { value: "today", label: "Today" }, { value: "week", label: "This week" }, { value: "late", label: lateCount ? `Overdue · ${lateCount}` : "Overdue" }]} />
            <div className="flex flex-wrap gap-2">
              <Dropdown variant="pill" label="Label" value={label} onChange={setLabel} options={[{ value: "all", label: "All labels" }, ...labels.map((l) => ({ value: l, label: l }))]} />
              <Dropdown<"any" | Priority> variant="pill" label="Priority" value={prio} onChange={setPrio} options={[{ value: "any", label: "Any priority" }, { value: "high", label: "High" }, { value: "normal", label: "Normal" }, { value: "low", label: "Low" }]} />
              <Dropdown<"manual" | "due"> variant="pill" label="Sort" value={sort} onChange={setSort} options={[{ value: "manual", label: "Sort: manual" }, { value: "due", label: "Sort: due date" }]} />
            </div>
          </div>
          <div className="grid gap-4 md:-mx-3 md:-mt-2 md:flex md:overflow-x-auto md:px-3 md:pt-2 md:pb-2">
            {COLS.map((s) => (
              <section
                key={s}
                aria-label={STATUS_LABEL[s]}
                onDragOver={(e) => { if (!drag) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; setOver(s); }}
                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver((o) => (o === s ? null : o)); }}
                onDrop={(e) => { e.preventDefault(); void drop(s); }}
                className={cn(col === s ? "" : "hidden", "-m-2 flex min-h-40 flex-col gap-2 rounded-card p-2 transition-colors md:flex md:w-[288px] md:shrink-0", drag && over === s && "bg-hover")}
              >
                <h2 className="hidden items-center gap-2 px-1 pb-2 md:flex">
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs leading-4 font-medium", BADGE[s])}><Icon name={ICON[s]} size={16} />{STATUS_LABEL[s]}</span>
                  <span className="mono text-xs font-normal text-text-3">{by(s).length}</span>
                  <button type="button" onClick={() => openTask(null, s)} aria-label={`Add task to ${STATUS_LABEL[s]}`} className="press ml-auto flex size-6 items-center justify-center rounded-control text-text-2 hover:bg-hover"><Icon name="plus" size={16} /></button>
                </h2>
                <Scroll hideBar className="-mx-3 -mt-2 md:max-h-[calc(100dvh-16rem)]" innerClass="flex flex-col gap-2 px-3 pt-2 pb-5">
                  <AnimatePresence initial={false}>{by(s).map((t) => <TaskCard key={t._id} t={t} today={today} onOpen={() => openTask(t)} onDone={complete} dragging={drag === t._id} onDragStart={() => setTimeout(() => setDrag(t._id), 0)} onDragEnd={() => { setDrag(null); setOver(null); }} />)}</AnimatePresence>
                  {!isLoading && by(s).length === 0 && <p className="rounded-card bg-hover px-3 py-6 text-center text-sm text-text-3">{s === "todo" ? "Nothing to do. Add a task above." : s === "done" ? "Finished tasks land here." : "Empty"}</p>}
                </Scroll>
              </section>
            ))}
          </div>
        </>
      )}
      {!archived && <Button variant="primary" className="fixed inset-x-4 bottom-[calc(108px+env(safe-area-inset-bottom))] z-20 h-12 shadow-2 md:hidden" onClick={() => openTask(null)}>New task</Button>}
      <TaskDialog task={edit} open={open} onClose={() => setOpen(false)} preset={newIn ? { status: newIn } : undefined} />
      {completer}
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
