"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/client/util";
import { control } from "./Field";
import { Icon } from "./Icon";

export type Option<T extends string = string> = { value: T; label: string };

type Pos = { top?: number; bottom?: number; left?: number; right?: number; minWidth: number; maxH: number };

const pill = "press h-9 rounded-control border border-edge bg-surface px-3 text-sm font-medium text-text hover:bg-hover pointer-coarse:h-11";

// Custom listbox: trigger button + portalled popover (escapes dialog scroll clipping), keyboard and typeahead, optional search.
export function Dropdown<T extends string>({ value, onChange, options, label, id, variant = "field", disabled, className, searchable }: {
  value: T; onChange: (v: T) => void; options: Option<T>[]; label?: string; id?: string; variant?: "field" | "pill"; disabled?: boolean; className?: string; searchable?: boolean;
}) {
  const uid = useId();
  const listId = `${uid}-list`;
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const typed = useRef({ s: "", t: 0 });
  const [pos, setPos] = useState<Pos | null>(null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const open = pos !== null;
  const search = searchable ?? options.length > 10;
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return n ? options.filter((o) => o.label.toLowerCase().includes(n)) : options;
  }, [options, q]);
  const cur = options.find((o) => o.value === value);
  const optId = (i: number) => `${uid}-o${i}`;

  const show = () => {
    const el = btn.current;
    if (!el || disabled) return;
    const r = el.getBoundingClientRect();
    const below = innerHeight - r.bottom, above = r.top;
    const up = below < 220 && above > below;
    const alignRight = r.left + 240 > innerWidth && r.right > 240;
    setQ("");
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setPos({
      ...(up ? { bottom: innerHeight - r.top + 4 } : { top: r.bottom + 4 }),
      ...(alignRight ? { right: innerWidth - r.right } : { left: r.left }),
      minWidth: r.width,
      maxH: Math.max(120, Math.min(320, (up ? above : below) - 16)),
    });
  };
  const close = (refocus = true) => { setPos(null); if (refocus) btn.current?.focus(); };
  const choose = (i: number) => { const o = shown[i]; if (!o) return; onChange(o.value); close(); };

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { const t = e.target as Node; if (!pop.current?.contains(t) && !btn.current?.contains(t)) setPos(null); };
    const drift = (e: Event) => { if (!pop.current?.contains(e.target as Node)) setPos(null); };
    document.addEventListener("pointerdown", away);
    window.addEventListener("resize", drift);
    window.addEventListener("scroll", drift, true);
    return () => { document.removeEventListener("pointerdown", away); window.removeEventListener("resize", drift); window.removeEventListener("scroll", drift, true); };
  }, [open]);
  useEffect(() => { if (open) document.getElementById(optId(active))?.scrollIntoView({ block: "nearest" }); });
  useEffect(() => { if (open && search) pop.current?.querySelector("input")?.focus(); }, [open, search]);

  const onKey = (e: React.KeyboardEvent) => {
    const k = e.key;
    if (!open) {
      if (k === "ArrowDown" || k === "ArrowUp" || k === "Enter" || k === " ") { e.preventDefault(); show(); }
      return;
    }
    const last = shown.length - 1;
    if (k === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (k === "Tab") close();
    else if (k === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(last, a + 1)); }
    else if (k === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (k === "Home") { e.preventDefault(); setActive(0); }
    else if (k === "End") { e.preventDefault(); setActive(last); }
    else if (k === "PageDown") { e.preventDefault(); setActive((a) => Math.min(last, a + 8)); }
    else if (k === "PageUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 8)); }
    else if (k === "Enter" || (k === " " && !search)) { e.preventDefault(); choose(active); }
    else if (!search && k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const now = Date.now(), t = typed.current;
      t.s = now - t.t > 600 ? k.toLowerCase() : t.s + k.toLowerCase();
      t.t = now;
      const i = shown.findIndex((o) => o.label.toLowerCase().startsWith(t.s));
      if (i >= 0) setActive(i);
    }
  };

  return (
    <>
      <button
        ref={btn}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && !search ? optId(active) : undefined}
        aria-label={label}
        disabled={disabled}
        onClick={() => (open ? close(false) : show())}
        onKeyDown={onKey}
        className={cn(variant === "pill" ? pill : control, "flex items-center justify-between gap-2 text-left", variant === "pill" && "w-auto", className)}
      >
        <span className="min-w-0 truncate">{cur?.label ?? ""}</span>
        <Icon name="down" className={cn("size-4 shrink-0 text-text-3 transition-transform duration-150", open && "rotate-180")} />
      </button>
      {pos && createPortal(
        <div
          ref={pop}
          style={{ position: "fixed", top: pos.top, bottom: pos.bottom, left: pos.left, right: pos.right, minWidth: pos.minWidth, maxHeight: pos.maxH }}
          className={cn("pop z-50 flex w-max max-w-[min(22rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-control bg-surface shadow-3 ring-1 ring-hairline", pos.bottom !== undefined ? "origin-bottom" : "origin-top")}
        >
          {search && (
            <div className="flex shrink-0 items-center gap-2 px-3 pt-2 pb-1">
              <Icon name="search" className="size-4 shrink-0 text-text-3" />
              <input
                aria-label="Search options"
                aria-controls={listId}
                aria-activedescendant={shown.length ? optId(active) : undefined}
                value={q}
                onChange={(e) => { setQ(e.target.value); setActive(0); }}
                onKeyDown={onKey}
                placeholder="Search"
                className="h-8 min-w-0 flex-1 bg-transparent text-sm placeholder:text-text-3 outline-none focus-visible:outline-none"
              />
            </div>
          )}
          <ul id={listId} role="listbox" aria-label={label} className="min-h-0 overflow-y-auto p-1">
            {shown.length === 0 && <li className="px-3 py-2 text-sm text-text-3">No matches</li>}
            {shown.map((o, i) => (
              <li
                key={o.value}
                id={optId(i)}
                role="option"
                aria-selected={o.value === value}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(i)}
                className={cn("flex min-h-8 cursor-pointer items-center justify-between gap-3 rounded-[6px] px-2.5 text-sm pointer-coarse:min-h-11", i === active && "bg-hover", o.value === value && "font-medium")}
              >
                <span className="truncate">{o.label}</span>
                {o.value === value && <Icon name="check" className="size-4 shrink-0 text-accent-text" />}
              </li>
            ))}
          </ul>
        </div>,
        document.body,
      )}
    </>
  );
}
