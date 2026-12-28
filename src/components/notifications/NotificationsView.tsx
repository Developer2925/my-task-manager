"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, IconButton } from "@/components/ui/Button";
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

async function remove(ids: string[]) {
  try {
    await api("/api/notifications/delete", "POST", { ids });
    await refresh("/api/notifications");
    toast(`${ids.length} ${ids.length === 1 ? "notification" : "notifications"} deleted`);
    return true;
  } catch (e) { toast((e as Error).message); return false; }
}

/** Touch and pen only: a press that stays put for half a second. A mouse uses the Select button instead. */
function useLongPress(onLong: () => void) {
  const timer = useRef<number>(0);
  const from = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const stop = () => { window.clearTimeout(timer.current); from.current = null; };
  return {
    /** True once after a long press, so the click that ends it is ignored. */
    consumed: () => { const f = fired.current; fired.current = false; return f; },
    props: {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.pointerType === "mouse") return;
        fired.current = false;
        from.current = { x: e.clientX, y: e.clientY };
        timer.current = window.setTimeout(() => { fired.current = true; navigator.vibrate?.(10); onLong(); }, 500);
      },
      onPointerMove: (e: React.PointerEvent) => { const f = from.current; if (f && Math.hypot(e.clientX - f.x, e.clientY - f.y) > 8) stop(); },
      onPointerUp: stop,
      onPointerCancel: stop,
      onPointerLeave: stop,
      // Android opens a context menu on long press; the press already did the job.
      onContextMenu: (e: React.MouseEvent) => { if (from.current || fired.current) e.preventDefault(); },
    },
  };
}

function Box({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={cn("flex size-5 shrink-0 items-center justify-center rounded-md transition-colors", on ? "bg-ink text-on-ink" : "border-[1.5px] border-control-edge")}>
      {on && <Icon name="check" size={14} />}
    </span>
  );
}

function Row({ n, tz, selecting, checked, onToggle, onEnter, onOpen, onDelete }: { n: NotificationView; tz: string; selecting: boolean; checked: boolean; onToggle: () => void; onEnter: () => void; onOpen: () => void; onDelete: () => void }) {
  const press = useLongPress(onEnter);
  return (
    <li className={cn("group relative -mx-4 flex items-start gap-1 px-4 transition-colors", checked && "bg-hover")}>
      <button
        type="button"
        {...(selecting ? { role: "checkbox", "aria-checked": checked } : {})}
        {...press.props}
        onClick={() => { if (press.consumed()) return; if (selecting) onToggle(); else onOpen(); }}
        className={cn("press flex min-w-0 flex-1 items-start gap-3 py-3 text-left select-none pointer-coarse:[-webkit-touch-callout:none]", !selecting && n.read && "cursor-default")}
      >
        {selecting ? <span className="mt-0.5"><Box on={checked} /></span> : <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")} />}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn("text-sm", n.read ? "text-text-2" : "font-medium")}>{n.title}{!n.read && <span className="sr-only"> (unread)</span>}</span>
          <span className="text-xs leading-4 text-text-2">{n.body}</span>
        </span>
        <time dateTime={n.createdAt} className="mono shrink-0 text-xs text-text-3">{when(n.createdAt, tz)}</time>
      </button>
      {!selecting && (
        <button type="button" aria-label={`Delete ${n.title}`} title="Delete" onClick={onDelete} className="press my-2 hidden size-8 shrink-0 items-center justify-center rounded-control text-text-2 opacity-0 hover:bg-hover hover:text-text focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 pointer-fine:flex">
          <Icon name="trash" size={16} />
        </button>
      )}
    </li>
  );
}

export function NotificationsView() {
  const { data, error } = useNotifications();
  const { data: me } = useMe();
  const [filter, setFilter] = useState<Filter>("all");
  const [sel, setSel] = useState<Set<string> | null>(null); // null: not selecting
  const [busy, setBusy] = useState(false);
  const tz = zoneOf(me?.settings.timeZone);
  const groups = useMemo(() => {
    const items = (data?.items ?? []).filter((n) => filter === "all" || !n.read);
    const today = day(new Date(), tz);
    const t: NotificationView[] = [];
    const e: NotificationView[] = [];
    for (const n of items) (day(new Date(n.createdAt), tz) === today ? t : e).push(n);
    return [["Today", t], ["Earlier", e]] as const;
  }, [data, filter, tz]);
  useEffect(() => {
    if (!sel) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setSel(null); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [sel]);
  if (!data && !error) return <NotificationsSkeleton />;
  const shownIds = groups.flatMap(([, l]) => l.map((n) => n.id));
  const shown = shownIds.length;
  // Only rows still on screen count, so a refresh or filter change never deletes what you cannot see.
  const picked = sel ? shownIds.filter((id) => sel.has(id)) : [];
  const toggle = (id: string) => setSel((c) => { const x = new Set(c); if (!x.delete(id)) x.add(id); return x; });
  const del = async (ids: string[]) => {
    if (!ids.length || busy) return;
    setBusy(true);
    if (await remove(ids)) setSel(null);
    setBusy(false);
  };
  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-4">
      <div className="page-head flex flex-col gap-3">
        {sel ? (
          <header className="flex items-center gap-2 md:gap-3">
            <IconButton label="Cancel selection" className="bg-hover" onClick={() => setSel(null)}><Icon name="x" /></IconButton>
            <h1 role="status" className="text-lg leading-6 font-semibold md:text-2xl md:leading-[30px]">{picked.length} selected</h1>
            <span className="flex-1" />
            <Button variant="ghost" disabled={picked.length === shown} onClick={() => setSel(new Set(shownIds))}>Select all</Button>
            <Button variant="danger" disabled={!picked.length || busy} onClick={() => void del(picked)}><Icon name="trash" />Delete</Button>
          </header>
        ) : (
          <header className="flex items-center justify-between gap-3">
            <h1 className="text-2xl leading-[30px] font-semibold">Notifications</h1>
            <div className="flex items-center gap-1">
              <Button variant="ghost" disabled={!shown} onClick={() => setSel(new Set())}>Select</Button>
              <Button variant="ghost" disabled={!data?.unread} title="Mark all read" onClick={() => void markRead({ all: true })}><Icon name="check" /><span className="max-sm:sr-only">Mark all read</span></Button>
            </div>
          </header>
        )}
        <Segmented<Filter> label="Show" className="w-44" value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "unread", label: "Unread" }]} />
      </div>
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
                <Row key={n.id} n={n} tz={tz} selecting={!!sel} checked={!!sel?.has(n.id)} onToggle={() => toggle(n.id)} onEnter={() => setSel(new Set([n.id]))} onOpen={() => !n.read && void markRead({ ids: [n.id] })} onDelete={() => void del([n.id])} />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
