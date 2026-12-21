"use client";
import { useEffect } from "react";
import { cn } from "@/lib/client/util";
import { Icon } from "./Icon";
import { Panel, usePopover } from "./Popover";

export type MenuItem = { label: string; onClick: () => void; danger?: boolean; disabled?: boolean };

// Kebab button that opens a small action menu (portalled, so dialogs and scrollers do not clip it).
export function Menu({ label, items, className }: { label: string; items: MenuItem[]; className?: string }) {
  const { anchor, pop, pos, open, show, close } = usePopover<HTMLButtonElement>(280, 176);
  useEffect(() => { if (open) pop.current?.querySelector<HTMLElement>("button:not([disabled])")?.focus(); }, [open, pop]);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.stopPropagation(); close(); anchor.current?.focus(); return; }
    if (e.key === "Tab") return close();
    const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const all = [...(pop.current?.querySelectorAll<HTMLElement>("button:not([disabled])") ?? [])];
    const i = all.indexOf(document.activeElement as HTMLElement);
    all[(i + d + all.length) % all.length]?.focus();
  };
  return (
    <>
      <button ref={anchor} type="button" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} onClick={() => (open ? close() : show())} className={cn("press inline-flex size-9 items-center justify-center rounded-control text-text-2 hover:bg-hover hover:text-text pointer-coarse:size-11", className)}><Icon name="more" size={20} /></button>
      {pos && (
        <Panel pop={pop} pos={pos} role="menu" aria-label={label} onKeyDown={onKey} className="min-w-44 py-1">
          {items.map((it) => (
            <button key={it.label} type="button" role="menuitem" disabled={it.disabled} onClick={() => { close(); anchor.current?.focus(); it.onClick(); }} className={cn("press flex h-10 items-center px-3 text-left text-sm hover:bg-hover disabled:opacity-45", it.danger ? "text-accent-text" : "text-text")}>{it.label}</button>
          ))}
        </Panel>
      )}
    </>
  );
}
