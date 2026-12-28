import { Bone, PageSkeleton, SkeletonCard, times } from "./Bone";

export function NotificationsSkeleton() {
  return (
    <PageSkeleton label="notifications" title="Notifications" actions={<Bone className="h-9 w-28 rounded-control" />}>
      <Bone className="h-9 w-44 rounded-control" />
      {[["Today", 3], ["Earlier", 3]].map(([g, n]) => (
        <section key={g as string} className="flex flex-col gap-2">
          <p className="text-xs leading-4 font-medium text-text-3">{g}</p>
          <SkeletonCard className="gap-0 py-1">
            {times(n as number, (i) => (
              <div key={i} className="flex items-start gap-3 py-3">
                <Bone className="mt-1 size-2 rounded-full" />
                <div className="flex flex-1 flex-col gap-1.5"><Bone className={`h-3 ${["w-48", "w-36", "w-44"][i % 3]}`} /><Bone className="h-2.5 w-56 max-w-full" /></div>
                <Bone className="h-2.5 w-12" />
              </div>
            ))}
          </SkeletonCard>
        </section>
      ))}
    </PageSkeleton>
  );
}
