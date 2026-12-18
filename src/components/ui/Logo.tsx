/** Brand mark: a seal ring with a check that breaks out of it. Colour follows `currentColor`. */
export function LogoMark({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={size <= 20 ? 2.2 : 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d="M19.8 10.2A8 8 0 1 1 15.88 5" />
      <path d="M7.5 12.5 11 16 19.2 6.2" />
    </svg>
  );
}

export function Logo({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={`flex items-center ${className ?? "gap-3 text-base"}`}>
      <LogoMark size={size} className="text-accent" />
      <span className="font-medium tracking-[-0.01em]">My Task Manager</span>
    </span>
  );
}
