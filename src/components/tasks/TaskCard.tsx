"use client";
import { motion } from "motion/react";
import { Icon } from "@/components/ui/Icon";
import { api, refresh } from "@/lib/client/api";
import { cn } from "@/lib/client/util";
import { STATUS_LABEL } from "./TaskDialog";
import { reasonLabel } from "@/lib/completion";
import type { Status, TaskView } from "@/lib/types";

const NEXT: Record<Status, Status> = { todo: "doing", doing: "done", blocked: "doing", done: "todo" };
const short = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

export const fmtDue = (t: TaskView, today?: string) => {
  if (!t.due) return "";
  if (today && t.due === today) return t.dueTime ? `Today · ${t.dueTime}` : "Today";
  const d = `${short(t.due)}${t.dueTime ? ` ${t.dueTime}` : ""}`;
  return today && t.due < today && t.status !== "done" ? `Overdue · ${d}` : d;
};

export function TaskCard({ t, today, onOpen, onDone }: { t: TaskView; today: string; onOpen: () => void; onDone: (t: TaskView) => void }) {
  const late = !!t.due && t.due < today && t.status !== "done";
  const done = t.subtasks.filter((s) => s.done).length;
  async function advance() {
    if (NEXT[t.status] === "done") return onDone(t);
    await api(`/api/tasks/${t._id}`, "PATCH", { status: NEXT[t.status] });
    await refresh("/api/tasks");
  }
  return (
    <motion.div layout transition={{ type: "spring", duration: 0.35, bounce: 0.1 }} className="press group relative flex w-full flex-col gap-2 rounded-card bg-surface p-3 text-left shadow-1 hover:shadow-2">
      <div className="flex items-start gap-2">
        <button type="button" onClick={onOpen} className={cn("min-w-0 flex-1 text-left text-sm leading-[21px] font-medium", t.status === "done" && "text-text-2")}>{t.title}</button>
        {t.priority === "high" && <Icon name="flag" size={16} className="shrink-0 text-accent-text" />}
        <button type="button" onClick={advance} aria-label={`${STATUS_LABEL[t.status]}. Move to ${STATUS_LABEL[NEXT[t.status]]}`} title={`Move to ${STATUS_LABEL[NEXT[t.status]]}`} className="press -my-0.5 flex size-6 shrink-0 items-center justify-center rounded-control text-text-2 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100 hover:bg-hover">
          <Icon name={t.status === "done" ? "st-done" : "check"} size={14} />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-4 text-text-3">
        {t.due && <span className={cn("flex items-center gap-1", late && "text-accent-text")}><Icon name="calendar" size={16} />{fmtDue(t, today)}</span>}
        {t.subtasks.length > 0 && <span className="flex items-center gap-1"><Icon name="subtask" size={16} /><span className="mono">{done}/{t.subtasks.length}</span></span>}
        {t.repeat !== "none" && <Icon name="repeat" size={16} />}
        {t.schedule && <Icon name="clock" size={16} />}
        {t.color && <span className="size-2 rounded-full" style={{ background: `var(--ev-${t.color})` }} title="Task colour" />}
      </div>
      {t.status === "done" && t.completion != null && t.completion < 100 && <p className="text-xs leading-4 text-text-2"><span className="mono font-medium">{t.completion}%</span> · {reasonLabel(t.reason)}</p>}
      {t.labels.length > 0 && <div className="flex flex-wrap gap-1">{t.labels.map((l) => <span key={l} className="rounded-full bg-hover px-2 py-1 text-xs leading-4 font-medium text-text-2">{l}</span>)}</div>}
    </motion.div>
  );
}
