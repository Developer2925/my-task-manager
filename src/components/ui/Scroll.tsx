"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/client/util";

/** Scroll area with its own overlay scrollbar (6 px, 10 px on hover or drag, fades after 900 ms idle). */
export function Scroll({ children, className, innerClass, startAt, hideBar }: { children: React.ReactNode; className?: string; innerClass?: string; startAt?: number; hideBar?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState({ top: 0, h: 0, show: false });
  const [live, setLive] = useState(false);
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drag = useRef<{ y: number; top: number } | null>(null);

  const measure = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    if (scrollHeight <= clientHeight + 1) return setThumb((t) => (t.show ? { top: 0, h: 0, show: false } : t));
    const h = Math.max(32, (clientHeight / scrollHeight) * clientHeight);
    setThumb({ h, top: (scrollTop / (scrollHeight - clientHeight)) * (clientHeight - h), show: true });
  }, []);

  const wake = useCallback(() => {
    setLive(true);
    clearTimeout(idle.current);
    idle.current = setTimeout(() => !drag.current && setLive(false), 900);
  }, []);

  useEffect(() => {
    if (startAt) box.current!.scrollTop = startAt;
  }, [startAt]);

  useEffect(() => {
    const el = box.current!;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    [...el.children].forEach((c) => ro.observe(c));
    return () => { ro.disconnect(); clearTimeout(idle.current); };
  }, [measure]);

  const onDown = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, top: box.current!.scrollTop };
    setLive(true);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current, el = box.current;
    if (!d || !el) return;
    const ratio = (el.scrollHeight - el.clientHeight) / (el.clientHeight - thumb.h);
    el.scrollTop = d.top + (e.clientY - d.y) * ratio;
  };
  const onUp = () => { drag.current = null; wake(); };

  return (
    <div className={cn("group relative min-h-0", className)} onPointerEnter={wake} onPointerMove={wake}>
      <div ref={box} onScroll={() => { measure(); wake(); }} tabIndex={0} className={cn("no-native-scroll h-full max-h-[inherit] overflow-y-auto overscroll-contain", innerClass)}>{children}</div>
      {thumb.show && !hideBar && (
        <div aria-hidden className="pointer-events-none absolute inset-y-1 right-0.5 w-2.5">
          <div
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp}
            className={cn("pointer-events-auto absolute right-0 rounded-full bg-edge transition-[width,opacity] duration-200", live ? "opacity-70" : "opacity-0", "hover:w-2.5 hover:opacity-90", "w-1.5")}
            style={{ top: thumb.top, height: thumb.h }}
          />
        </div>
      )}
    </div>
  );
}
