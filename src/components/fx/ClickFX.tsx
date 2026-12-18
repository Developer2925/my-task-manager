"use client";
import { useEffect } from "react";

/** A ring ripple at the pointer on every press. Plain DOM + Web Animations, no React renders. */
export function ClickFX() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const r = document.createElement("span");
      Object.assign(r.style, { position: "fixed", left: `${e.clientX - 14}px`, top: `${e.clientY - 14}px`, width: "28px", height: "28px", borderRadius: "999px", border: "1.5px solid var(--accent)", pointerEvents: "none", zIndex: "99" });
      document.body.appendChild(r);
      const a = r.animate([{ transform: "scale(0.3)", opacity: 0.7 }, { transform: "scale(1.6)", opacity: 0 }], { duration: 420, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
      a.onfinish = () => r.remove();
    };
    addEventListener("pointerdown", down, { passive: true });
    return () => removeEventListener("pointerdown", down);
  }, []);
  return null;
}
