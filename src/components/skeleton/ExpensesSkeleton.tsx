import { Bone, PageSkeleton, SkeletonCard, times } from "./Bone";

export function ExpensesSkeleton() {
  return (
    <PageSkeleton label="expenses" title="Expenses" wide actions={<><Bone className="h-9 w-20 rounded-control sm:w-24" /><Bone className="h-9 w-20 rounded-control sm:w-28" /></>}>
      <div className="flex items-center gap-2"><Bone className="size-5 rounded-full" /><Bone className="h-3.5 w-28" /><Bone className="size-5 rounded-full" /></div>
      <div className="grid grid-cols-2 overflow-hidden rounded-card bg-surface shadow-1 lg:grid-cols-4">
        {times(4, (i) => <div key={i} className="flex flex-col gap-2 p-4"><Bone className="h-2.5 w-20" /><Bone className="h-7 w-24" /><Bone className="h-2.5 w-32" /></div>)}
      </div>
      <Bone className="h-9 w-full rounded-control sm:w-80" />
      <SkeletonCard className="gap-0">
        {times(7, (i) => (
          <div key={i} className={`flex h-[60px] items-center gap-4 sm:h-[52px] sm:gap-6 ${i > 3 ? "max-sm:hidden" : ""}`}>
            <Bone className="hidden h-3 w-12 sm:block" />
            <div className="flex flex-1 flex-col gap-1.5"><Bone className={`h-3 ${["w-36", "w-28", "w-32"][i % 3]}`} /><Bone className="h-2.5 w-48 max-w-full sm:w-56" /></div>
            <Bone className="hidden h-5 w-[72px] rounded-full sm:block" />
            <div className="flex flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-6"><Bone className="h-3 w-12" /><Bone className="h-[18px] w-16 rounded-full sm:h-5 sm:w-[76px]" /></div>
          </div>
        ))}
      </SkeletonCard>
    </PageSkeleton>
  );
}
