"use client";
import { useEffect, useId, useState } from "react";
import { cn, normTime } from "@/lib/client/util";
import { control } from "./Field";
import { Icon } from "./Icon";
import { Panel, usePopover } from "./Popover";

const pad = (n: number) => String(n).padStart(2, "0");
const SLOTS = Array.from({ length: 96 }, (_, i) => `${pad(Math.floor(i / 4))}:${pad((i % 4) * 15)}`);

// Type a time (9, 930, 09:30) or pick a 15-minute slot. Commits on Enter, blur or pick; bad input reverts.
export function TimePicker({ value, onChange, id, label, disabled, className }: { value: string; onChange: (v: string) => void; id?: string; label?: string; disabled?: boolean; className?: string }) {
  const uid = useId();
  const { anchor, pop, pos, open, show, close: hide } = usePopover<HTMLDivElement>(260, 120);
  const [draft, setDraft] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const optId = (i: number) => `${uid}-o${i}`;

  const commit = () => {
    if (draft === null) return;
    const n = normTime(draft);
    if (n !== null && n !== value) onChange(n);
    setDraft(null);
  };
  const openIt = () => {
    if (disabled || open) return;
    const at = SLOTS.indexOf(value);
    setActive(at >= 0 ? at : value ? SLOTS.findIndex((s) => s >= value) : -1);
    show();
  };
  const pick = (s: string) => { onChange(s); setDraft(null); hide(); };

  useEffect(() => {
    if (!open) return;
    const list = pop.current?.querySelector("ul");
    const el = active >= 0 ? (list?.children[active] as HTMLElement | undefined) : undefined;
    if (list && el) list.scrollTop = el.offsetTop - list.clientHeight / 2 + el.offsetHeight / 2;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- centre once on open; later moves use scrollIntoView below
  }, [open]);
  useEffect(() => { if (open && active >= 0) document.getElementById(optId(active))?.scrollIntoView({ block: "nearest" }); });

  const onKey = (e: React.KeyboardEvent) => {
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowUp") {
      e.preventDefault();
      if (!open) return openIt();
      const i = Math.min(95, Math.max(0, active + (k === "ArrowDown" ? 1 : -1)));
      setActive(i);
      setDraft(SLOTS[i]);
    } else if (k === "Enter" && (open || draft !== null)) { e.preventDefault(); commit(); hide(); }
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
          aria-controls={open ? `${uid}-list` : undefined}
          aria-activedescendant={open && active >= 0 ? optId(active) : undefined}
          autoComplete="off"
          inputMode="numeric"
          placeholder="--:--"
          disabled={disabled}
          value={draft ?? value}
          onChange={(e) => { setDraft(e.target.value); setActive(-1); if (!open) openIt(); }}
          onFocus={(e) => { e.target.select(); openIt(); }}
          onClick={openIt}
          onBlur={() => { commit(); hide(); }}
          onKeyDown={onKey}
          className={cn(control, "mono pr-9")}
        />
        <Icon name="clock" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-3" />
      </div>
      {pos && (
        <Panel pop={pop} pos={pos} onMouseDown={(e) => e.preventDefault()} className="min-w-28">
          <ul id={`${uid}-list`} role="listbox" aria-label={label} className="min-h-0 overflow-y-auto p-1">
            {SLOTS.map((s, i) => (
              <li
                key={s}
                id={optId(i)}
                role="option"
                aria-selected={s === value}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(s)}
                className={cn("mono flex min-h-8 cursor-pointer items-center justify-between gap-3 rounded-[6px] px-2.5 text-sm pointer-coarse:min-h-11", i === active && "bg-hover", s === value && "font-medium")}
              >
                {s}
                {s === value && <Icon name="check" className="size-4 text-accent-text" />}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
