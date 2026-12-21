import { cn } from "@/lib/client/util";

/** One grey placeholder block. Size and shape come from className. */
export function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("skeleton block rounded-md", className)} />;
}

export function SkeletonCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("flex flex-col gap-3 rounded-card bg-surface p-4 shadow-1", className)}>{children}</div>;
}

/** Real title (it is static), bones for everything that depends on data. */
export function PageSkeleton({ label, title, actions, wide, children }: { label: string; title: string; actions?: React.ReactNode; wide?: boolean; children: React.ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={cn("mx-auto flex flex-col gap-4", wide ? "max-w-[1400px]" : "max-w-[1180px]")}>
      <span className="sr-only">Loading {label}</span>
      <header className="page-head flex items-center justify-between gap-3">
        <h1 className="text-2xl leading-[30px] font-semibold">{title}</h1>
        <div className="flex items-center gap-2">{actions}</div>
      </header>
      {children}
    </div>
  );
}

export const times = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
