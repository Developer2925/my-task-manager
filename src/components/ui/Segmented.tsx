"use client";
import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/client/util";

export function Segmented<T extends string>({ value, onChange, options, label, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string; className?: string }) {
  const gid = useId();
  return (
    <div role="radiogroup" aria-label={label} className={cn("flex gap-0.5 rounded-control bg-hover p-1", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)} className={cn("press relative flex h-7 flex-1 items-center justify-center rounded-md px-2 text-sm whitespace-nowrap pointer-coarse:h-9", on ? "font-medium text-text" : "text-text-2 hover:text-text")}>
            {on && <motion.span layoutId={gid} className="absolute inset-0 rounded-md bg-surface shadow-1" transition={{ type: "spring", duration: 0.35, bounce: 0.12 }} />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
