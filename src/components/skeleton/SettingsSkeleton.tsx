import { Bone, PageSkeleton, SkeletonCard, times } from "./Bone";

const Fields = ({ n }: { n: number }) => (
  <>{times(n, (i) => <div key={i} className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">{times(2, (j) => <div key={j} className={`flex flex-col gap-1.5 ${j ? "max-sm:hidden" : ""}`}><Bone className="h-2.5 w-20" /><Bone className="h-9 w-full rounded-control" /></div>)}</div>)}</>
);

export function SettingsSkeleton() {
  return (
    <PageSkeleton label="settings" title="Settings" actions={<Bone className="h-9 w-24 rounded-control md:hidden" />}>
      <Bone className="h-9 w-full rounded-control md:w-60" />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          <SkeletonCard className="gap-0 px-0">
            <div className="flex flex-wrap items-start justify-between gap-3 px-4 pb-3">
              <div className="flex flex-col gap-1.5"><Bone className="h-3.5 w-28" /><Bone className="h-2.5 w-64 max-w-full" /></div>
              <Bone className="h-9 w-32 rounded-control" />
            </div>
            {times(3, (i) => (
              <div key={i} className={`flex h-[60px] items-center gap-3 px-4 ${i > 1 ? "max-sm:hidden" : ""}`}>
                <Bone className="size-9 rounded-full" />
                <div className="flex flex-col gap-1.5"><Bone className="h-3 w-28" /><Bone className="h-2.5 w-40" /></div>
                <span className="flex-1" /><Bone className="h-6 w-6" />
              </div>
            ))}
          </SkeletonCard>
          <SkeletonCard>
            <div className="flex flex-col gap-1.5"><Bone className="h-3.5 w-14" /><Bone className="h-2.5 w-72 max-w-full" /></div>
            <Fields n={5} />
            <Bone className="h-9 w-28 rounded-control" />
          </SkeletonCard>
        </div>
        <div className="hidden flex-col gap-4 lg:flex">
          <SkeletonCard><Bone className="h-3.5 w-24" /><div className="grid grid-cols-3 gap-2">{times(3, (i) => <Bone key={i} className="h-[72px] rounded-control" />)}</div></SkeletonCard>
          <SkeletonCard><Bone className="h-3.5 w-32" /><Fields n={4} /><Bone className="h-9 w-28 rounded-control" /></SkeletonCard>
        </div>
      </div>
    </PageSkeleton>
  );
}
