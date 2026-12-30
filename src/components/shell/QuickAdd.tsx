"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { TaskDialog } from "@/components/tasks/TaskDialog";
import { EventDialog } from "@/components/calendar/EventDialog";
import { useMe } from "@/lib/client/api";
import { cn, todayIn } from "@/lib/client/util";

type Kind = "task" | "event";

/** Floating button that opens "New event" and "New task". Task sits closest to the thumb. */
export function QuickAdd() {
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<Kind | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const task = useRef<HTMLButtonElement>(null);
  // Stable: Dialog re-runs its focus effect when onClose changes.
  const closeDialog = useCallback(() => setDialog(null), []);
  const close = () => { setOpen(false); button.current?.focus(); };
  const pick = (kind: Kind) => { close(); setDialog(kind); }; // focus first, so the dialog hands it back to the button

  useEffect(() => {
    if (!open) return;
    task.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    // Tabbing elsewhere closes it, also when focus wraps round to the top of the page. A press on an action never moves focus out.
    const onFocus = (e: FocusEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("keydown", onKey);
    addEventListener("focusin", onFocus);
    return () => { removeEventListener("keydown", onKey); removeEventListener("focusin", onFocus); };
  }, [open]);

  const action = (kind: Kind, label: string, icon: IconName, order: number) => (
    <motion.div className="pointer-events-auto" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.18, delay: order * 0.04, ease: [0.23, 1, 0.32, 1] } }} exit={{ opacity: 0, y: 8, transition: { duration: 0.12 } }}>
      <button ref={kind === "task" ? task : undefined} type="button" onClick={() => pick(kind)} className="press flex h-12 items-center gap-3 rounded-full bg-surface pr-5 pl-4 text-sm font-semibold text-text shadow-2 hover:bg-hover">
        <Icon name={icon} size={20} />{label}
      </button>
    </motion.div>
  );

  return (
    <>
      <AnimatePresence>
        {open && <motion.div aria-hidden onClick={close} className="fixed inset-0 z-30 max-md:bg-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }} />}
      </AnimatePresence>
      <div ref={root} className="pointer-events-none fixed right-4 bottom-[calc(80px+env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-3 md:right-6 md:bottom-6">
        <AnimatePresence>
          {open && <div key="menu" id="quick-add" className="flex flex-col items-end gap-3">
            {action("event", "New event", "calendar", 1)}
            {action("task", "New task", "tasks", 0)}
          </div>}
        </AnimatePresence>
        <button ref={button} type="button" onClick={() => (open ? close() : setOpen(true))} aria-label="Quick add" aria-expanded={open} aria-controls="quick-add" className="press pointer-events-auto flex size-14 items-center justify-center rounded-full bg-ink text-on-ink shadow-2 hover:shadow-3">
          <Icon name="plus" size={24} className={cn("transition-transform duration-200 ease-out", open && "rotate-45")} />
        </button>
      </div>
      <TaskDialog task={null} open={dialog === "task"} onClose={closeDialog} />
      <EventDialog event={null} preset={me ? { date: todayIn(me.settings.timeZone) } : undefined} open={dialog === "event"} onClose={closeDialog} />
    </>
  );
}
