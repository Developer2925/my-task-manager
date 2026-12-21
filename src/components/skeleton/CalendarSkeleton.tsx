import { Bone, PageSkeleton, SkeletonCard, times } from "./Bone";

const EVENTS = [[0, 1, 40], [1, 3, 60], [2, 0, 40], [2, 5, 40], [3, 4, 60], [4, 1, 40], [5, 2, 40], [6, 2, 60]];

export function CalendarSkeleton() {
  return (
    <PageSkeleton label="calendar" title="Calendar" wide actions={<><Bone className="h-9 w-16 rounded-control" /><Bone className="h-9 w-28 rounded-control md:w-52" /><Bone className="hidden h-9 w-24 rounded-control md:block" /></>}>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[224px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <SkeletonCard className="gap-2.5">
            <Bone className="h-3.5 w-28" />
            {times(5, (r) => <div key={r} className="flex justify-between">{times(7, (c) => <Bone key={c} className="size-6 rounded-full" />)}</div>)}
          </SkeletonCard>
          <div className="hidden flex-col gap-2.5 lg:flex">
            <Bone className="h-2.5 w-20" />
            {[2, 1, 2].map((n, g) => (
              <div key={g} className="flex flex-col gap-2.5">
                <Bone className="h-2.5 w-32" />
                {times(n, (i) => <div key={i} className="flex items-center gap-2"><Bone className="size-3.5 rounded-sm" /><Bone className="h-2.5 w-20" /></div>)}
              </div>
            ))}
          </div>
        </div>
        <SkeletonCard className="hidden gap-0 overflow-hidden p-0 lg:flex">
          <div className="relative h-[690px]">
            {times(7, (c) => <span key={c} className="absolute top-3 flex flex-col items-center gap-1.5" style={{ left: `calc(56px + ${c} * (100% - 56px) / 7)`, width: "calc((100% - 56px) / 7)" }}><Bone className="h-2.5 w-6" /><Bone className="h-[22px] w-7 rounded-full" /></span>)}
            {times(9, (i) => <span key={i} className="absolute inset-x-0 h-px bg-hairline" style={{ top: 64 + i * 70 }} />)}
            {times(8, (i) => <span key={i} className="absolute left-3" style={{ top: 70 + i * 70 }}><Bone className="h-2.5 w-9" /></span>)}
            {EVENTS.map(([c, r, h], i) => <span key={i} className="absolute" style={{ left: `calc(56px + ${c} * (100% - 56px) / 7 + 5px)`, width: "calc((100% - 56px) / 7 - 10px)", top: 72 + r * 70, height: h }}><Bone className="size-full" /></span>)}
          </div>
        </SkeletonCard>
        <div className="flex flex-col gap-4 lg:hidden">
          {times(2, (d) => (
            <SkeletonCard key={d} className="gap-2.5">
              <Bone className="h-3.5 w-24" />
              <Bone className="h-9 w-full rounded-md" />
              <Bone className="h-9 w-4/5 rounded-md" />
            </SkeletonCard>
          ))}
        </div>
      </div>
    </PageSkeleton>
  );
}
