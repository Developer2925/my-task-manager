import { Bone, PageSkeleton, SkeletonCard, times } from "./Bone";

const W = ["w-48", "w-64", "w-56", "w-72", "w-40", "w-60", "w-52"];

export function TodaySkeleton() {
  return (
    <PageSkeleton label="Today" title="Today" wide actions={<Bone className="h-9 w-24 rounded-control" />}>
      <Bone className="h-11 rounded-control" />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4 lg:col-start-2 lg:row-start-1">
          <SkeletonCard>
            <div className="flex justify-between"><Bone className="h-3 w-24" /><Bone className="hidden h-3 w-20 sm:block" /></div>
            <Bone className="h-8 w-28" />
            <Bone className="h-1.5 w-full rounded-full" />
            <div className="flex gap-2"><Bone className="h-9 w-24 rounded-control" /><Bone className="h-9 w-20 rounded-control" /></div>
          </SkeletonCard>
          <SkeletonCard className="hidden gap-3.5 lg:flex">
            <Bone className="h-3.5 w-28" />
            {times(4, (i) => <div key={i} className="flex items-center gap-2.5"><Bone className="h-3 w-10" /><Bone className="size-2 rounded-full" /><Bone className="h-3 w-40" /></div>)}
          </SkeletonCard>
        </div>
        <SkeletonCard className="gap-2 lg:col-start-1 lg:row-start-1">
          {times(3, (g) => (
            <div key={g} className="flex flex-col gap-2">
              <Bone className={g ? "mt-2 h-3 w-24" : "h-3 w-20"} />
              {times(g === 1 ? 3 : 2, (r) => (
                <div key={r} className="flex h-10 items-center gap-3">
                  <Bone className="size-4 rounded-full" />
                  <Bone className={`h-3 ${W[(g * 3 + r) % W.length]} max-w-[55%]`} />
                  <span className="flex-1" />
                  <Bone className="hidden h-5 w-14 rounded-full sm:block" />
                  <Bone className="size-2 rounded-full" />
                </div>
              ))}
            </div>
          ))}
        </SkeletonCard>
      </div>
    </PageSkeleton>
  );
}
