import { Bone, PageSkeleton, SkeletonCard, times } from "./Bone";

const COLS = [3, 3, 2, 3];

export function TasksSkeleton() {
  return (
    <PageSkeleton label="tasks" title="Tasks" wide actions={<><Bone className="size-9 rounded-full md:hidden" /><Bone className="hidden h-9 w-40 rounded-control md:block" /><Bone className="h-9 w-24 rounded-control" /></>}>
      <Bone className="h-11 rounded-control" />
      <div className="flex items-center justify-between gap-2">
        <Bone className="h-10 w-full rounded-control md:h-9 md:w-80" />
        <div className="hidden gap-2 md:flex"><Bone className="h-9 w-24 rounded-control" /><Bone className="h-9 w-28 rounded-control" /><Bone className="h-9 w-28 rounded-control" /></div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-4">
        {COLS.map((n, c) => (
          <div key={c} className={`flex flex-col gap-2.5 ${c ? "max-md:hidden" : ""}`}>
            <div className="hidden items-center gap-2 md:flex"><Bone className="h-5 w-[72px] rounded-full" /><Bone className="h-3 w-3.5" /></div>
            {times(n, (i) => (
              <SkeletonCard key={i} className="gap-2 p-3.5 md:p-3">
                <Bone className="h-3 w-full max-w-[85%]" />
                <Bone className="h-3 w-3/5" />
                {(i + c) % 2 === 0 && <Bone className="h-2.5 w-28" />}
                <Bone className="h-5 w-14 rounded-full" />
              </SkeletonCard>
            ))}
          </div>
        ))}
      </div>
    </PageSkeleton>
  );
}
