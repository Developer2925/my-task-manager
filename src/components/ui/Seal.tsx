"use client";
import { motion } from "motion/react";

/** The signature: a vermilion ring with a check, tilted. Stamps in when `stamp` is set. */
export function Seal({ stamp = false, size = 24, decorative = false }: { stamp?: boolean; size?: number; decorative?: boolean }) {
  return (
    <motion.span
      {...(decorative ? { "aria-hidden": true } : { "aria-label": "Day saved", role: "img" })}
      className="inline-flex shrink-0 items-center justify-center text-accent"
      style={{ width: size, height: size, rotate: -6 }}
      initial={stamp ? { scale: 1.4, opacity: 0.4 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.12, ease: [0.23, 1, 0.32, 1] }}
    >
      <svg width={size - 2} height={size - 2} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <circle cx="12" cy="12" r="10" />
        <path d="m7.5 12.5 3 3 6-7" />
      </svg>
    </motion.span>
  );
}
