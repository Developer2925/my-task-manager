"use client";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { useMedia } from "@/lib/client/useMedia";

/** Dot follows 1:1, ring follows on a spring. Fine pointers only; hidden over text inputs; off for reduced motion. */
export function Cursor() {
  const [mode, setMode] = useState<"idle" | "link" | "text">("idle");
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 380, damping: 32, mass: 0.6 });
  const ry = useSpring(y, { stiffness: 380, damping: 32, mass: 0.6 });

  const fine = useMedia("(pointer: fine)");
  const calm = useMedia("(prefers-reduced-motion: reduce)");
  const on = fine && !calm;

  useEffect(() => {
    if (!on) return;
    document.documentElement.classList.add("has-cursor");
    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const t = e.target as Element | null;
      if (t?.closest("input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable=true]")) setMode("text");
      else if (t?.closest("a,button,[role=button],[role=radio],[role=switch],label,select,summary")) setMode("link");
      else setMode("idle");
    };
    const leave = () => { x.set(-100); y.set(-100); };
    addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.documentElement.classList.remove("has-cursor");
    };
  }, [on, x, y]);

  if (!on) return null;
  const hide = mode === "text";
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100]">
      <motion.div className="absolute top-0 left-0 size-1.5 rounded-full bg-ink" style={{ x, y, translateX: "-50%", translateY: "-50%", opacity: hide ? 0 : 1 }} />
      <motion.div
        className="absolute top-0 left-0 rounded-full border"
        style={{ x: rx, y: ry, translateX: "-50%", translateY: "-50%" }}
        animate={{ width: mode === "link" ? 40 : 28, height: mode === "link" ? 40 : 28, opacity: hide ? 0 : 1, borderColor: mode === "link" ? "var(--accent)" : "var(--edge)" }}
        transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
      />
    </div>
  );
}
