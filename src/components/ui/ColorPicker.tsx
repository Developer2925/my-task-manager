"use client";
import { EVENT_COLORS } from "@/lib/palette";
import { cn } from "@/lib/client/util";
import { Icon } from "./Icon";

/** Eleven swatches plus "Default". Default follows the account colour, so nothing is stored when it is chosen. */
export function ColorPicker({ value, onChange, label, defaultColor }: { value: string | null; onChange: (v: string | null) => void; label: string; defaultColor: number }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-2">
      <button type="button" role="radio" aria-checked={value === null} aria-label="Default colour" title="Default colour" onClick={() => onChange(null)} className={cn("press flex size-7 items-center justify-center rounded-full ring-offset-2 ring-offset-surface", value === null && "ring-2 ring-text")} style={{ background: `var(--acc-${defaultColor})` }}>
        {value === null && <Icon name="check" size={14} className="text-white" />}
      </button>
      {EVENT_COLORS.map((c) => (
        <button key={c.id} type="button" role="radio" aria-checked={value === c.id} aria-label={c.name} title={c.name} onClick={() => onChange(c.id)} className={cn("press flex size-7 items-center justify-center rounded-full ring-offset-2 ring-offset-surface", value === c.id && "ring-2 ring-text")} style={{ background: `var(--ev-${c.id})` }}>
          {value === c.id && <Icon name="check" size={14} className="text-surface" />}
        </button>
      ))}
    </div>
  );
}
