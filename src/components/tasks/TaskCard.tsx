"use client";
import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import { api, refresh } from "@/lib/client/api";
import { cn } from "@/lib/client/util";
import { STATUS_LABEL } from "./TaskDialog";
import { Linked } from "@/components/ui/Linked";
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

export function TaskCard({ t, today, onOpen, onDone, onDragStart, onDragEnd, dragging }: { t: TaskView; today: string; onOpen: () => void; onDone: (t: TaskView) => void; onDragStart?: () => void; onDragEnd?: () => void; dragging?: boolean }) {
  // Native drag events: motion.div reserves the React onDragStart/onDragEnd props for its own drag system.
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !onDragStart) return;
    el.draggable = true;
    const start = (e: DragEvent) => { e.dataTransfer?.setData("text/plain", t._id); if (e.dataTransfer) e.dataTransfer.effectAllowed = "move"; onDragStart(); };
    const end = () => onDragEnd?.();
    el.addEventListener("dragstart", start);
    el.addEventListener("dragend", end);
    return () => { el.removeEventListener("dragstart", start); el.removeEventListener("dragend", end); };
  }, [t._id, onDragStart, onDragEnd]);
  const late = !!t.due && t.due < today && t.status !== "done";
  const done = t.subtasks.filter((s) => s.done).length;
  const more = !!t.notes.trim() || t.subtasks.length > 0 || (t.status === "done" && !!t.reasonNote);
  async function advance() {
    if (NEXT[t.status] === "done") return onDone(t);
    await api(`/api/tasks/${t._id}`, "PATCH", { status: NEXT[t.status] });
    await refresh("/api/tasks");
  }
  return (
    <motion.div ref={ref} onClick={(e) => { if (!(e.target as HTMLElement).closest("a,button")) onOpen(); }} layout="position" transition={{ type: "spring", duration: 0.35, bounce: 0.1 }} className={cn("press group/card relative flex w-full cursor-pointer flex-col gap-2 rounded-card bg-surface p-3 text-left shadow-1 hover:shadow-2", dragging && "opacity-40")}>
      <div className="flex items-start gap-2">
        <button type="button" onClick={onOpen} className={cn("min-w-0 flex-1 text-left text-sm leading-[21px] font-medium", t.status === "done" && "text-text-2")}>{t.title}</button>
        {t.priority === "high" && <Icon name="flag" size={16} className="shrink-0 text-accent-text" />}
        <button type="button" onClick={advance} aria-label={`${STATUS_LABEL[t.status]}. Move to ${STATUS_LABEL[NEXT[t.status]]}`} title={`Move to ${STATUS_LABEL[NEXT[t.status]]}`} className="press -my-0.5 flex size-6 shrink-0 items-center justify-center rounded-control text-text-2 hover:bg-hover">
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
      {more && (
        // Expands on hover or keyboard focus. Hover is only applied on devices that can hover; touch taps open the dialog.
        <div className="-mb-1 grid grid-rows-[0fr] transition-[grid-template-rows] duration-200 ease-out group-focus-within/card:grid-rows-[1fr] group-hover/card:grid-rows-[1fr] motion-reduce:transition-none">
          <div className="min-h-0 overflow-hidden">
            <div className="flex flex-col gap-2 pt-1 pb-1 opacity-0 transition-opacity duration-200 group-focus-within/card:opacity-100 group-hover/card:opacity-100 motion-reduce:transition-none">
              {t.status === "done" && t.reasonNote && <p className="text-xs leading-4 break-words text-text-2">{t.reasonNote}</p>}
              {t.notes.trim() && <p className="line-clamp-6 text-xs leading-4 break-words whitespace-pre-line text-text-2"><Linked text={t.notes} /></p>}
              {t.subtasks.length > 0 && (
                <ul className="flex flex-col gap-1">
                  {t.subtasks.map((s) => (
                    <li key={s.id} className="flex items-start gap-2 text-xs leading-4">
                      <span className={cn("mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-full", s.done ? "bg-accent-tint text-accent-text" : "bg-hover")}>{s.done && <Icon name="check" size={10} />}</span>
                      <span className={cn("break-words", s.done ? "text-text-3 line-through" : "text-text-2")}>{s.title}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
