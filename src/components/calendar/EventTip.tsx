"use client";
import { Icon } from "@/components/ui/Icon";
import { Linked } from "@/components/ui/Linked";
import { Panel, placeAround } from "@/components/ui/Popover";
import { addDays } from "@/lib/client/util";
import type { EventView, Me } from "@/lib/types";
import { MeetingIcon, meetingLabel } from "./Meeting";

export type Tip = { e: EventView; r: DOMRect };

const day = (s: string) => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }); };

export function when(e: EventView): string {
  if (e.allDay) {
    const last = addDays(e.end.slice(0, 10), -1), first = e.start.slice(0, 10);
    const tag = e.timeUnset === "all" ? "Time not set" : "All day";
    return last > first ? `${day(first)} – ${day(last)} · ${tag}` : `${day(first)} · ${tag}`;
  }
  const s = e.start.slice(0, 10), t = e.end.slice(0, 10);
  if (e.timeUnset === "end") return `${day(s)} · ${e.start.slice(11, 16)} – end not set`;
  return s === t ? `${day(s)} · ${e.start.slice(11, 16)}–${e.end.slice(11, 16)}` : `${day(s)} ${e.start.slice(11, 16)} – ${day(t)} ${e.end.slice(11, 16)}`;
}

// Hover card for an event chip. It stays open while the pointer is on it, so links inside can be clicked.
export function EventTip({ tip, me, pop, onEnter, onLeave }: { tip: Tip | null; me: Me | undefined; pop: React.RefObject<HTMLDivElement | null>; onEnter: () => void; onLeave: () => void }) {
  if (!tip) return null;
  const pos = placeAround(tip.r, 280, 300);
  if (!pos) return null;
  const { e } = tip;
  const acct = me?.accounts.find((a) => a.id === e.accountId);
  const cal = acct?.calendars.find((c) => c.calId === e.calendarId);
  return (
    <Panel pop={pop} pos={{ ...pos, minWidth: 0 }} role="tooltip" onMouseEnter={onEnter} onMouseLeave={onLeave} className="w-72 max-w-[calc(100vw-1rem)]">
      <div className="flex min-h-0 flex-col gap-1.5 overflow-y-auto p-3">
      <p className={`text-sm leading-5 font-semibold break-words ${e.cancelled ? "text-text-3 line-through" : ""}`}>{e.title}</p>
      {e.cancelled && <p className="text-xs font-medium text-text-2">Cancelled</p>}
      {e.done && <p className="flex items-center gap-1 text-xs font-medium text-text-2"><Icon name="check" size={12} />Done</p>}
      <p className="mono text-xs text-text-2">{when(e)}</p>
      {e.meeting && <p className="flex items-center gap-1.5 text-xs text-text-2"><MeetingIcon kind={e.meeting} size={14} />{meetingLabel(e.meeting)}</p>}
      {e.location && <p className="flex items-start gap-1.5 text-xs text-text-2"><Icon name="pin" className="mt-0.5 size-3.5 shrink-0 text-text-3" /><span className="break-words"><Linked text={e.location} /></span></p>}
      {e.description && <p className="max-h-24 shrink-0 overflow-y-auto text-xs break-words whitespace-pre-line text-text-2"><Linked text={e.description} /></p>}
      <p className="mt-0.5 flex items-center gap-1.5 border-t border-hairline pt-1.5 text-xs text-text-3">
        <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--acc-${acct?.color ?? 1})` }} />
        <span className="truncate">{cal?.summary ?? "Calendar"}{acct ? ` · ${acct.email}` : ""}</span>
      </p>
      <p className="text-xs text-text-3">Click to open</p>
      </div>
    </Panel>
  );
}
