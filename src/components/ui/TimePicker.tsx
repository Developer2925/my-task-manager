"use client";
import { useEffect, useId, useState } from "react";
import { cn, normTime } from "@/lib/client/util";
import { toMin } from "@/lib/dates";
import { control } from "./Field";
import { Icon } from "./Icon";
import { Panel, usePopover } from "./Popover";

const pad = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, i) => pad(i));
const MINUTES = Array.from({ length: 60 }, (_, i) => pad(i));
const fmt = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

function Column({ items, selected, label, onPick }: { items: string[]; selected: string; label: string; onPick: (v: string) => void }) {
  return (
    <ul role="listbox" aria-label={label} className="no-native-scroll max-h-56 min-h-0 w-14 overflow-y-auto p-1">
      {items.map((x) => (
        <li
          key={x}
          role="option"
          aria-selected={x === selected}
          onClick={() => onPick(x)}
          className={cn("mono flex min-h-8 cursor-pointer items-center justify-center rounded-[6px] text-sm pointer-coarse:min-h-11", x === selected ? "bg-ink font-medium text-on-ink" : "hover:bg-hover")}
        >
          {x}
        </li>
      ))}
    </ul>
  );
}

// Type a time (9, 930, 09:30) or pick the hour and the minute separately. Arrow keys move one minute, Page Up/Down one hour.
// Commits on Enter, blur or pick; bad input reverts.
export function TimePicker({ value, onChange, id, label, disabled, className, clearable }: { value: string; onChange: (v: string) => void; id?: string; label?: string; disabled?: boolean; className?: string; clearable?: boolean }) {
  const uid = useId();
  const { anchor, pop, pos, open, show, close: hide } = usePopover<HTMLDivElement>(260, 144);
  const [draft, setDraft] = useState<string | null>(null);
  const [h, m] = value ? value.split(":") : ["", ""];

  const commit = () => {
    if (draft === null) return;
    const n = normTime(draft);
    if (n !== null && n !== value) onChange(n);
    setDraft(null);
  };
  const openIt = () => { if (!disabled && !open) show(); };
  const pickHour = (x: string) => { onChange(`${x}:${m || "00"}`); setDraft(null); };
  const pickMinute = (x: string) => { onChange(`${h || "09"}:${x}`); setDraft(null); hide(); };

  // Centre the chosen hour and minute when the panel opens.
  useEffect(() => {
    if (!open) return;
    pop.current?.querySelectorAll("ul").forEach((list) => {
      const el = list.querySelector<HTMLElement>('[aria-selected="true"]');
      if (el) list.scrollTop = el.offsetTop - list.clientHeight / 2 + el.offsetHeight / 2;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- centre once on open only
  }, [open]);

  const step = (by: number) => {
    const base = normTime(draft ?? value) || "09:00";
    onChange(fmt(Math.min(1439, Math.max(0, toMin(base) + by))));
    setDraft(null);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowUp") { e.preventDefault(); if (!open) openIt(); step(k === "ArrowDown" ? 1 : -1); }
    else if (k === "PageDown" || k === "PageUp") { e.preventDefault(); if (!open) openIt(); step(k === "PageDown" ? 60 : -60); }
    else if (k === "Enter" && (open || draft !== null)) { e.preventDefault(); commit(); hide(); }
    else if (k === "Escape" && open) { e.preventDefault(); e.stopPropagation(); setDraft(null); hide(); }
  };

  return (
    <>
      <div ref={anchor} className={cn("relative", className)}>
        <input
          id={id}
          aria-label={label}
          role="combobox"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-controls={open ? `${uid}-panel` : undefined}
          autoComplete="off"
          inputMode="numeric"
          placeholder={clearable ? "Not set" : "--:--"}
          disabled={disabled}
          value={draft ?? value}
          onChange={(e) => { setDraft(e.target.value); if (!open) openIt(); }}
          onFocus={(e) => { e.target.select(); openIt(); }}
          onClick={openIt}
          onBlur={() => { commit(); hide(); }}
          onKeyDown={onKey}
          className={cn(control, "mono pr-9")}
        />
        <Icon name="clock" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-3" />
      </div>
      {pos && (
        <Panel pop={pop} pos={pos} id={`${uid}-panel`} role="dialog" aria-label={label ?? "Pick a time"} onMouseDown={(e) => e.preventDefault()} className="min-w-28">
          {clearable && (
            <button type="button" aria-pressed={!value} onClick={() => { onChange(""); setDraft(null); hide(); }} className={cn("press mx-1 mt-1 flex h-8 w-[calc(100%-0.5rem)] items-center justify-center rounded-[6px] text-sm pointer-coarse:h-11", !value ? "bg-ink font-medium text-on-ink" : "hover:bg-hover")}>Not set</button>
          )}
          <div className="flex gap-0.5">
            <Column items={HOURS} selected={h} label="Hour" onPick={pickHour} />
            <Column items={MINUTES} selected={m} label="Minute" onPick={pickMinute} />
          </div>
        </Panel>
      )}
    </>
  );
}
