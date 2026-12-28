"use client";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { toast } from "@/components/ui/Toast";
import { NotificationsSkeleton } from "@/components/skeleton/NotificationsSkeleton";
import { api, refresh, useMe, useNotifications } from "@/lib/client/api";
import { cn, zoneOf } from "@/lib/client/util";
import type { NotificationView } from "@/lib/types";

type Filter = "all" | "unread";

const day = (d: Date, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d);

function when(iso: string, tz: string, now = new Date()) {
  const d = new Date(iso);
  const mins = Math.round((now.getTime() - d.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  if (day(d, tz) === day(now, tz)) return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "numeric", month: "short" }).format(d);
}

async function markRead(body: { ids: string[] } | { all: true }) {
  try { await api("/api/notifications/read", "POST", body); await refresh("/api/notifications"); } catch (e) { toast((e as Error).message); }
}

export function NotificationsView() {
  const { data, error } = useNotifications();
  const { data: me } = useMe();
  const [filter, setFilter] = useState<Filter>("all");
  const tz = zoneOf(me?.settings.timeZone);
  const groups = useMemo(() => {
    const items = (data?.items ?? []).filter((n) => filter === "all" || !n.read);
    const today = day(new Date(), tz);
    const t: NotificationView[] = [];
    const e: NotificationView[] = [];
    for (const n of items) (day(new Date(n.createdAt), tz) === today ? t : e).push(n);
    return [["Today", t], ["Earlier", e]] as const;
  }, [data, filter, tz]);
  if (!data && !error) return <NotificationsSkeleton />;
  const shown = groups.reduce((s, [, l]) => s + l.length, 0);
  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-4">
      <header className="page-head flex items-center justify-between gap-3">
        <h1 className="text-2xl leading-[30px] font-semibold">Notifications</h1>
        <Button variant="ghost" disabled={!data?.unread} onClick={() => void markRead({ all: true })}><Icon name="check" />Mark all read</Button>
      </header>
      <Segmented<Filter> label="Show" className="w-44" value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "unread", label: "Unread" }]} />
      {error && <p role="alert" className="text-sm text-accent-text">Could not load notifications. Try again in a moment.</p>}
      {shown === 0 && !error ? (
        <div className="flex flex-col items-center gap-2 rounded-card bg-surface px-6 py-16 text-center shadow-1">
          <Icon name="bell" size={24} className="text-text-3" />
          <p className="text-base font-semibold">{filter === "unread" ? "You are all caught up" : "No notifications yet"}</p>
          <p className="max-w-sm text-sm text-text-2">{filter === "unread" ? "Nothing unread." : "Turn on an alert when you edit an event. It shows up here when it is time."}</p>
        </div>
      ) : (
        groups.map(([g, list]) => list.length > 0 && (
          <section key={g} aria-label={g} className="flex flex-col gap-2">
            <h2 className="text-xs leading-4 font-medium text-text-3">{g}</h2>
            <ul className="divide-y divide-hairline rounded-card bg-surface px-4 py-1 shadow-1">
              {list.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => !n.read && void markRead({ ids: [n.id] })} className={cn("press flex w-full items-start gap-3 py-3 text-left", n.read && "cursor-default")}>
                    <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")} />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className={cn("truncate text-sm", n.read ? "text-text-2" : "font-medium")}>{n.title}{!n.read && <span className="sr-only"> (unread)</span>}</span>
                      <span className="text-xs leading-4 text-text-2">{n.body}</span>
                    </span>
                    <time dateTime={n.createdAt} className="mono shrink-0 text-xs text-text-3">{when(n.createdAt, tz)}</time>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
