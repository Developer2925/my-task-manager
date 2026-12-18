"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/client/util";

export type Pos = { top?: number; bottom?: number; left?: number; right?: number; minWidth: number; maxH: number };

// Where a panel goes relative to an anchor rect: below it, or above when there is more room there.
export function placeAround(r: DOMRect, cap: number, width: number): Pos | null {
  if (r.bottom < 0 || r.top > innerHeight) return null;
  // On phones the tab bar (64px) sits over the bottom edge, so room below the anchor ends above it.
  const below = innerHeight - (innerWidth < 768 ? 72 : 0) - r.bottom, above = r.top;
  const up = below < Math.min(cap, 260) && above > below;
  const alignRight = r.left + width > innerWidth && r.right > width;
  return {
    ...(up ? { bottom: innerHeight - r.top + 4 } : { top: r.bottom + 4 }),
    ...(alignRight ? { right: Math.max(8, innerWidth - r.right) } : { left: Math.max(8, r.left) }),
    minWidth: r.width,
    maxH: Math.max(120, Math.min(cap, (up ? above : below) - 16)),
  };
}

// Anchored popover state: opens below (or above) the anchor, follows scroll/resize, closes on outside press.
export function usePopover<E extends HTMLElement = HTMLButtonElement>(cap = 320, width = 240) {
  const anchor = useRef<E>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<Pos | null>(null);
  const open = pos !== null;

  const measure = (): Pos | null => {
    const el = anchor.current;
    if (!el) return null;
    return placeAround(el.getBoundingClientRect(), cap, width);
  };
  const show = () => setPos(measure());
  // For one popover shared by many triggers (e.g. each date cell): anchor to whichever was clicked.
  const showAt = (el: E) => { anchor.current = el; setPos(measure()); };
  const close = () => setPos(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { const t = e.target as Node; if (!pop.current?.contains(t) && !anchor.current?.contains(t)) setPos(null); };
    const follow = (e: Event) => { if (!pop.current?.contains(e.target as Node)) setPos((p) => (p ? measure() : p)); };
    document.addEventListener("pointerdown", away);
    window.addEventListener("resize", follow);
    window.addEventListener("scroll", follow, true);
    return () => { document.removeEventListener("pointerdown", away); window.removeEventListener("resize", follow); window.removeEventListener("scroll", follow, true); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measure only reads refs and constants
  }, [open]);

  return { anchor, pop, pos, open, show, showAt, close };
}

export function Panel({ pop, pos, className, children, ...rest }: { pop: React.RefObject<HTMLDivElement | null>; pos: Pos } & React.HTMLAttributes<HTMLDivElement>) {
  // The width is only known once rendered: slide the panel back inside the screen if it would run past an edge.
  useLayoutEffect(() => {
    const el = pop.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    let dx = 0;
    if (r.right > innerWidth - 8) dx = innerWidth - 8 - r.right;
    if (r.left + dx < 8) dx = 8 - r.left;
    if (dx) { el.style.setProperty("left", `${r.left + dx}px`); el.style.setProperty("right", "auto"); }
  }, [pos, pop]);
  return createPortal(
    <div
      {...rest}
      ref={pop}
      style={{ position: "fixed", top: pos.top, bottom: pos.bottom, left: pos.left, right: pos.right, minWidth: pos.minWidth, maxHeight: pos.maxH }}
      className={cn("pop z-50 flex flex-col overflow-hidden rounded-control bg-surface shadow-3 ring-1 ring-hairline", pos.bottom !== undefined ? "origin-bottom" : "origin-top", className)}
    >
      {children}
    </div>,
    document.body,
  );
}
