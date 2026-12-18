"use client";
import { cn } from "@/lib/client/util";

type Variant = "primary" | "secondary" | "ghost" | "danger";
const V: Record<Variant, string> = {
  primary: "bg-ink text-on-ink hover:opacity-90",
  secondary: "bg-surface text-text border border-edge hover:bg-hover",
  ghost: "text-text hover:bg-hover",
  danger: "bg-accent text-white hover:opacity-90",
};

export function Button({ variant = "secondary", className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      {...p}
      className={cn("press inline-flex h-9 items-center justify-center gap-2 rounded-control px-4 text-sm font-medium whitespace-nowrap pointer-coarse:h-11 disabled:pointer-events-none disabled:opacity-45", V[variant], className)}
    />
  );
}

export function IconButton({ label, className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...p}
      className={cn("press inline-flex size-9 items-center justify-center rounded-control text-text-2 hover:bg-hover hover:text-text pointer-coarse:size-11", className)}
    />
  );
}
