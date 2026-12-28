export const Card = ({ id, title, hint, action, children, flush }: { id?: string; title: string; hint?: string; action?: React.ReactNode; children: React.ReactNode; flush?: boolean }) => (
  <section id={id} aria-label={title} className="flex scroll-mt-8 flex-col gap-3 rounded-card bg-surface py-4 shadow-1">
    <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 px-4"><div className="min-w-48 flex-1"><h2 className="text-base leading-[22px] font-semibold">{title}</h2>{hint && <p className="text-xs leading-4 text-text-2">{hint}</p>}</div>{action}</header>
    <div className={flush ? "" : "flex flex-col gap-3 px-4"}>{children}</div>
  </section>
);
