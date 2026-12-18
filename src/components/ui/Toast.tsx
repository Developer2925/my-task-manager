"use client";
import { AnimatePresence, motion } from "motion/react";
import { useSyncExternalStore } from "react";

type T = { id: number; msg: string; action?: { label: string; run: () => void } };
let items: T[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function toast(msg: string, action?: T["action"]) {
  const id = Date.now() + Math.random();
  items = [...items, { id, msg, action }];
  emit();
  setTimeout(() => dismiss(id), 4000);
}
const dismiss = (id: number) => {
  items = items.filter((t) => t.id !== id);
  emit();
};

export function Toaster() {
  const list = useSyncExternalStore((cb) => (subs.add(cb), () => subs.delete(cb)), () => items, () => items);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 md:bottom-6">
      <AnimatePresence>
        {list.map((t) => (
          <motion.div key={t.id} layout initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.14 } }} className="pointer-events-auto flex items-center gap-4 rounded-control bg-ink px-4 py-2 text-sm text-on-ink shadow-3">
            {t.msg}
            {t.action && (
              <button className="font-medium underline underline-offset-2" onClick={() => { t.action!.run(); dismiss(t.id); }}>{t.action.label}</button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
