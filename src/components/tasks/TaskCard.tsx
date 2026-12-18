"use client";
import { motion } from "motion/react";
import { Icon } from "@/components/ui/Icon";
import { api, refresh } from "@/lib/client/api";
import { cn } from "@/lib/client/util";
import { STATUS_LABEL } from "./TaskDialog";
import type { Status, TaskView } from "@/lib/types";

const ICON = { todo: "st-todo", doing: "st-doing", blocked: "st-blocked", done: "st-done" } as const;
const TONE: Record<Status, string> = { todo: "text-todo", doing: "text-doing", blocked: "text-blocked", done: "text-done" };
const NEXT: Record<Status, Status> = { todo: "doing", doing: "done", blocked: "doing", done: "todo" };

export const fmtDue = (t: TaskView) => (t.due ? `${new Date(`${t.due}T00:00`).toLocaleDateString("en", { day: "numeric", month: "short" })}${t.dueTime ? ` ${t.dueTime}` : ""}` : "");

export function TaskCard({ t, today, onOpen }: { t: TaskView; today: string; onOpen: () => void }) {
  const late = !!t.due && t.due < today && t.status !== "done";
  const done = t.subtasks.filter((s) => s.done).length;
  async function advance(e: React.MouseEvent) {
    e.stopPropagation();
    await api(`/api/tasks/${t._id}`, "PATCH", { status: NEXT[t.status] });
    await refresh("/api/tasks");
  }
  return (
    <motion.div layout transition={{ type: "spring", duration: 0.35, bounce: 0.1 }} className="press group flex w-full gap-3 rounded-card bg-surface p-3 text-left shadow-1 hover:shadow-2">
      <button type="button" onClick={advance} aria-label={`${STATUS_LABEL[t.status]}. Move to ${STATUS_LABEL[NEXT[t.status]]}`} title={`Move to ${STATUS_LABEL[NEXT[t.status]]}`} className={cn("mt-0.5 shrink-0", TONE[t.status])}>
        <Icon name={ICON[t.status]} size={18} />
      </button>
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 flex-col gap-1 text-left">
        <span className={cn("text-sm font-medium", t.status === "done" && "text-text-3 line-through")}>{t.title}</span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-3">
          {t.due && <span className={cn(late && "font-medium text-accent-text")}>{late ? "Overdue " : ""}{fmtDue(t)}</span>}
          {t.priority === "high" && <span className="inline-flex items-center gap-1 text-accent-text"><Icon name="flag" size={12} />High</span>}
          {t.subtasks.length > 0 && <span>{done}/{t.subtasks.length} subtasks</span>}
          {t.repeat !== "none" && <span className="inline-flex items-center gap-1"><Icon name="repeat" size={12} />{t.repeat}</span>}
          {t.color && <span className="size-2.5 rounded-full" style={{ background: `var(--ev-${t.color})` }} title="Task colour" />}
          {t.schedule && <span className="inline-flex items-center gap-1"><Icon name="calendar" size={12} />On calendar</span>}
          {t.labels.map((l) => <span key={l} className="rounded-full bg-hover px-2 py-0.5">{l}</span>)}
        </span>
      </button>
    </motion.div>
  );
}
