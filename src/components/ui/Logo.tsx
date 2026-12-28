/** Brand mark: a ring that is not closed yet, and the red dot. The ring follows `currentColor`; the dot is always the accent. */
export function LogoMark({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden className={className}>
      <path d="M73.2 43.8A24 24 0 1 1 56.2 26.8" stroke="currentColor" strokeWidth={size <= 20 ? 11 : 9} strokeLinecap="round" />
      <circle cx="67" cy="33" r={size <= 20 ? 6.5 : 5.5} fill="var(--accent)" />
    </svg>
  );
}

export function Logo({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={`flex items-center ${className ?? "gap-3 text-base"}`}>
      <LogoMark size={size} />
      <span className="brand">tasky</span>
    </span>
  );
}
