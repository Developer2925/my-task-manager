"use client";
import { useEffect, useState } from "react";
import { useMe } from "@/lib/client/api";
import { addDays, cn, todayIn } from "@/lib/client/util";
import { control } from "./Field";
import { Icon } from "./Icon";
import { Panel, usePopover } from "./Popover";

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addMonths = (s: string, n: number) => {
  const d = parse(s), day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return iso(d);
};
const VALID = /^\d{4}-\d{2}-\d{2}$/;
const DOW = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const fmt = (s: string) => parse(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

// Calendar popover for a YYYY-MM-DD value. Past dates are allowed; `min` greys out earlier days.
export function DatePicker({ value, onChange, min, id, label, disabled, className }: { value: string; onChange: (v: string) => void; min?: string; id?: string; label?: string; disabled?: boolean; className?: string }) {
  const { data: me } = useMe();
  const today = todayIn(me?.settings.timeZone);
  const weekStart = me?.settings.weekStart ?? 1;
  const { anchor, pop, pos, open, show, close: hide } = usePopover<HTMLButtonElement>(400, 330);
  const [cursor, setCursor] = useState(today);
  const ok = VALID.test(value);

  const openIt = () => { setCursor(ok ? value : min && min > today ? min : today); show(); };
  const close = (refocus = true) => { hide(); if (refocus) anchor.current?.focus(); };
  const choose = (d: string) => { if (min && d < min) return; onChange(d); close(); };

  useEffect(() => {
    if (!open) return;
    const a = document.activeElement;
    if (a === anchor.current || a === document.body || a?.hasAttribute("data-iso")) pop.current?.querySelector<HTMLElement>(`[data-iso="${cursor}"]`)?.focus();
  }, [open, cursor, pop, anchor]);

  const onKey = (e: React.KeyboardEvent) => {
    const step: Record<string, (c: string) => string> = {
      ArrowLeft: (c) => addDays(c, -1), ArrowRight: (c) => addDays(c, 1), ArrowUp: (c) => addDays(c, -7), ArrowDown: (c) => addDays(c, 7),
      PageUp: (c) => addMonths(c, -1), PageDown: (c) => addMonths(c, 1),
    };
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "Tab") close();
    else if (step[e.key] && (e.target as HTMLElement).hasAttribute("data-iso")) { e.preventDefault(); setCursor(step[e.key]); }
  };

  const first = parse(cursor);
  first.setDate(1);
  const gridStart = addDays(iso(first), -((first.getDay() - weekStart + 7) % 7));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const title = parse(cursor).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const nav = "press flex size-8 items-center justify-center rounded-control text-text-2 hover:bg-hover pointer-coarse:size-10";

  return (
    <>
      <button
        ref={anchor}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
        disabled={disabled}
        onClick={() => (open ? close(false) : openIt())}
        onKeyDown={(e) => { if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); openIt(); } }}
        className={cn(control, "flex items-center justify-between gap-2 text-left", className)}
      >
        <span className={cn("min-w-0 truncate", !ok && "text-text-3")}>{ok ? fmt(value) : "Pick a date"}</span>
        <Icon name="calendar" className="size-4 shrink-0 text-text-3" />
      </button>
      {pos && (
        <Panel pop={pop} pos={pos} role="dialog" aria-label="Choose a date" onKeyDown={onKey} className="w-[19.5rem] p-3 pointer-coarse:w-80">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Previous month" className={nav} onClick={() => setCursor(addMonths(cursor, -1))}><Icon name="left" /></button>
            <p aria-live="polite" className="text-sm font-medium">{title}</p>
            <button type="button" aria-label="Next month" className={nav} onClick={() => setCursor(addMonths(cursor, 1))}><Icon name="right" /></button>
          </div>
          <div className="grid grid-cols-7 text-center text-xs text-text-3">
            {Array.from({ length: 7 }, (_, i) => <span key={i} className="py-1">{DOW[(weekStart + i) % 7]}</span>)}
          </div>
          <div role="grid" className="grid grid-cols-7 gap-y-0.5">
            {cells.map((d) => {
              const off = !!min && d < min, sel = ok && d === value, out = d.slice(0, 7) !== cursor.slice(0, 7);
              return (
                <button
                  key={d}
                  type="button"
                  data-iso={d}
                  tabIndex={d === cursor ? 0 : -1}
                  disabled={off}
                  aria-label={fmt(d)}
                  aria-pressed={sel}
                  aria-current={d === today ? "date" : undefined}
                  onClick={() => choose(d)}
                  className={cn(
                    "press mx-auto flex size-9 items-center justify-center rounded-full text-sm tabular-nums pointer-coarse:size-10",
                    sel ? "bg-ink font-medium text-on-ink" : "hover:bg-hover",
                    !sel && d === today && "text-accent-text ring-1 ring-accent",
                    !sel && out && "text-text-3",
                    off && "cursor-not-allowed opacity-35 hover:bg-transparent",
                  )}
                >
                  {Number(d.slice(8))}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between border-t border-hairline pt-2">
            <button type="button" disabled={!!min && today < min} className="press h-8 rounded-control px-2 text-sm font-medium text-accent-text hover:bg-hover disabled:opacity-40" onClick={() => choose(today)}>Today</button>
          </div>
        </Panel>
      )}
    </>
  );
}
