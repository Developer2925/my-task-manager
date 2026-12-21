import { Bone, PageSkeleton, SkeletonCard, times } from "./Bone";

const BARS = [80, 90, 86, 84, 0, 0, 88, 60, 40, 0, 80, 90, 84, 56, 88, 0, 0, 86, 90, 80, 70, 88, 90, 0, 84, 80, 60, 56];

export function WorkSkeleton() {
  return (
    <PageSkeleton label="work sheet" title="Work sheet" wide actions={<><Bone className="h-9 w-20 rounded-control sm:w-24" /><Bone className="h-9 w-24 rounded-control" /></>}>
      <div className="flex items-center gap-2"><Bone className="size-5 rounded-full" /><Bone className="h-3.5 w-28" /><Bone className="size-5 rounded-full" /></div>
      <div className="grid grid-cols-2 overflow-hidden rounded-card bg-surface shadow-1 lg:grid-cols-5">
        {times(5, (i) => (
          <div key={i} className={`flex flex-col gap-2 p-4 ${i === 4 ? "col-span-2 lg:col-span-1" : ""}`}>
            <Bone className="h-2.5 w-24" /><Bone className="h-7 w-24" /><Bone className="h-2.5 w-32" />
          </div>
        ))}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          <SkeletonCard>
            <div className="flex justify-between"><Bone className="h-3.5 w-24" /><Bone className="hidden h-2.5 w-44 sm:block" /></div>
            <div className="flex h-28 items-end gap-1">{BARS.map((h, i) => <span key={i} className="flex flex-1 items-end" style={{ height: `${Math.max(h, 3)}%` }}><Bone className="size-full rounded-sm" /></span>)}</div>
          </SkeletonCard>
          <SkeletonCard className="gap-0">
            {times(8, (i) => (
              <div key={i} className={`h-14 items-center gap-6 sm:h-[46px] sm:flex ${i > 3 ? "max-sm:hidden" : "flex"}`}>
                <div className="flex flex-1 flex-col gap-1.5 sm:flex-none sm:flex-row sm:gap-6"><Bone className="h-3 w-24 sm:w-14" /><Bone className="h-2.5 w-36 sm:h-3 sm:w-[72px]" /></div>
                <Bone className="hidden size-4 rounded-full sm:block" /><Bone className="hidden h-3 w-24 sm:block" /><Bone className="hidden h-3 w-20 sm:block" />
                <span className="hidden flex-1 sm:block" /><Bone className="hidden h-3 w-10 sm:block" /><Bone className="h-1.5 w-14 rounded-full" />
              </div>
            ))}
          </SkeletonCard>
        </div>
        <SkeletonCard className="hidden gap-3.5 lg:flex">
          <div className="flex justify-between"><div className="flex flex-col gap-1.5"><Bone className="h-3.5 w-24" /><Bone className="h-2.5 w-36" /></div><Bone className="size-5 rounded-full" /></div>
          <Bone className="h-9 w-full rounded-control" /><Bone className="h-5 w-full" />
          {times(2, (i) => <div key={i} className="grid grid-cols-2 gap-3">{times(2, (j) => <div key={j} className="flex flex-col gap-1.5"><Bone className="h-2.5 w-12" /><Bone className="h-9 w-full rounded-control" /></div>)}</div>)}
          <Bone className="h-7 w-28" /><Bone className="h-16 w-full rounded-control" />
          <div className="flex gap-2"><Bone className="h-9 w-24 rounded-control" /><Bone className="h-9 w-20 rounded-control" /></div>
        </SkeletonCard>
      </div>
    </PageSkeleton>
  );
}
