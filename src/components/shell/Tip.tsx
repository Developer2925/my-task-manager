import { createWarmth } from "@/lib/sidebar";

const warmth = createWarmth((warm) => document.documentElement.toggleAttribute("data-tip-warm", warm));

/** Spread on the element that owns a <Tip>. Styles live in globals.css. */
export const tipHost = { onPointerEnter: warmth.enter, onPointerLeave: warmth.leave };

/** Label beside a sidebar control, on hover or keyboard focus. Decorative: the control carries its own accessible name. */
export function Tip({ label }: { label: string }) {
  return <span aria-hidden className="tip">{label}</span>;
}
