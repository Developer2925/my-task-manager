"use client";
import { useState } from "react";
import { EVENT_COLORS, isHex, parseHex } from "@/lib/palette";
import { cn } from "@/lib/client/util";
import { Icon } from "./Icon";

/** Eleven swatches plus "Default". Default follows the account colour, so nothing is stored when it is chosen. `custom` adds any colour by picker or hex code. */
export function ColorPicker({ value, onChange, label, defaultColor, custom }: { value: string | null; onChange: (v: string | null) => void; label: string; defaultColor: number; custom?: boolean }) {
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
      {custom && <CustomColor value={value} onChange={onChange} />}
    </div>
  );
}

function CustomColor({ value, onChange }: { value: string | null; onChange: (v: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null); // what is typed, until the field loses focus
  const on = isHex(value);
  const shown = draft ?? (on ? value : "");
  return (
    <>
      <label title="Pick any colour" className={cn("press relative block size-7 cursor-pointer rounded-full ring-offset-2 ring-offset-surface", on && "ring-2 ring-text")} style={{ background: on ? value : "conic-gradient(#f87171, #fbbf24, #4ade80, #22d3ee, #818cf8, #e879f9, #f87171)" }}>
        <input type="color" aria-label="Pick any colour" value={on ? value : "#808080"} onChange={(e) => { setDraft(null); onChange(e.target.value); }} className="absolute inset-0 size-full cursor-pointer opacity-0" />
      </label>
      <input
        aria-label="Hex colour" aria-invalid={draft ? !parseHex(draft) : undefined} placeholder="#1a2b3c" maxLength={7} spellCheck={false} value={shown}
        onChange={(e) => { setDraft(e.target.value); const h = parseHex(e.target.value); if (h) onChange(h); }}
        onBlur={() => setDraft(null)}
        className="mono h-7 w-24 rounded-control border border-edge bg-surface px-2 text-xs text-text placeholder:text-text-3 aria-invalid:border-accent-text pointer-coarse:h-9"
      />
    </>
  );
}
