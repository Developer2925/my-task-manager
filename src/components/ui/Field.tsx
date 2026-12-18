"use client";
import { useId } from "react";
import { cn } from "@/lib/client/util";

export const control = "h-9 w-full rounded-control border border-edge bg-surface px-3 text-sm text-text placeholder:text-text-3 pointer-coarse:h-11 disabled:opacity-45";

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: (id: string) => React.ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <label htmlFor={id} className="text-xs font-medium text-text-2">{label}</label>
      {children(id)}
      {error ? <p role="alert" className="text-xs text-accent-text">{error}</p> : hint ? <p className="text-xs text-text-3">{hint}</p> : null}
    </div>
  );
}

export const Input = ({ className, ...p }: React.InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cn(control, p.type === "time" || p.type === "number" ? "mono" : "", className)} />;
// Ctrl/Cmd+Enter adds a new line (browsers do nothing with it by default).
export const Textarea = ({ className, onKeyDown, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea
    {...p}
    onKeyDown={(e) => {
      onKeyDown?.(e);
      if (e.defaultPrevented || e.key !== "Enter" || !(e.metaKey || e.ctrlKey)) return;
      e.preventDefault();
      const t = e.currentTarget;
      t.setRangeText("\n", t.selectionStart, t.selectionEnd, "end");
      t.dispatchEvent(new Event("input", { bubbles: true }));
    }}
    className={cn(control, "h-auto min-h-20 py-2", className)}
  />
);

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn("press relative h-5 w-9 shrink-0 rounded-full transition-colors", checked ? "bg-ink" : "bg-hover ring-1 ring-edge")}>
      <span className={cn("absolute top-0.5 size-4 rounded-full transition-[left] duration-200", checked ? "left-[18px] bg-on-ink" : "left-0.5 bg-edge")} />
    </button>
  );
}
