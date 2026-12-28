"use client";
import { useEffect } from "react";
import { Icon } from "@/components/ui/Icon";
import { Panel, type Pos } from "@/components/ui/Popover";
import { useEvents } from "@/lib/client/api";
import { addDays } from "@/lib/client/util";
import { timeLabel } from "@/lib/eventTime";
import type { AccountView, EventView } from "@/lib/types";

const label = (d: string) => { const [y, m, dd] = d.split("-").map(Number); return new Date(y, m - 1, dd).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }); };
const onDay = (e: EventView, d: string) => e.start.slice(0, 10) <= d && d <= (e.allDay ? addDays(e.end.slice(0, 10), -1) : e.end.slice(0, 10));

// Events of one day plus "Add event", opened from a date in the mini month.
export function DayCard({ day, pos, pop, accounts, onClose, onEvent, onAdd }: { day: string; pos: Pos; pop: React.RefObject<HTMLDivElement | null>; accounts: AccountView[]; onClose: () => void; onEvent: (e: EventView) => void; onAdd: (d: string) => void }) {
  const { data, isLoading } = useEvents(day, day);
  const list = (data?.events ?? []).filter((e) => onDay(e, day)).sort((a, b) => Number(!a.allDay) - Number(!b.allDay) || a.start.localeCompare(b.start));
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    document.addEventListener("keydown", esc, true);
    return () => document.removeEventListener("keydown", esc, true);
  }, [onClose]);
  return (
    <Panel pop={pop} pos={pos} role="dialog" aria-label={`Events on ${label(day)}`} className="w-72 max-w-[calc(100vw-1rem)]">
      <div className="flex min-h-0 flex-col p-3">
        <p className="text-sm font-semibold">{label(day)}</p>
        <ul className="mt-2 flex min-h-0 flex-col gap-0.5 overflow-y-auto">
          {isLoading && <li className="py-1 text-xs text-text-3">Loading</li>}
          {!isLoading && list.length === 0 && <li className="py-1 text-xs text-text-3">No events this day.</li>}
          {list.map((e) => (
            <li key={e.id}>
              <button type="button" onClick={() => onEvent(e)} className="press flex w-full items-start gap-2 rounded-control px-1.5 py-1 text-left text-sm hover:bg-hover">
                <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: `var(--acc-${accounts.find((a) => a.id === e.accountId)?.color ?? 1})` }} />
                <span className="min-w-0 flex-1">
                  <span className={`block break-words ${e.cancelled ? "text-text-3 line-through" : e.done ? "text-text-3" : ""}`}>{e.done && <Icon name="check" size={12} className="mr-0.5 inline align-[-1px]" />}{e.title}</span>
                  <span className="mono block text-xs text-text-3">{timeLabel(e)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => onAdd(day)} className="press mt-2 flex h-9 items-center justify-center gap-1.5 rounded-control bg-ink text-sm font-medium text-on-ink hover:opacity-90 pointer-coarse:h-11">
          <Icon name="plus" size={14} />Add event
        </button>
      </div>
    </Panel>
  );
}
