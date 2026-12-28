"use client";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { Linked } from "@/components/ui/Linked";
import { useState } from "react";
import { api, refresh, useMe } from "@/lib/client/api";
import { toast } from "@/components/ui/Toast";
import type { EventView } from "@/lib/types";
import { when } from "./EventTip";
import { MeetingIcon, meetingLabel } from "./Meeting";

/** Read-only view of a saved event. Edit hands it to the edit dialog. */
export function EventPreview({ event, onClose, onEdit }: { event: EventView | null; onClose: () => void; onEdit: (e: EventView) => void }) {
  const { data: me } = useMe();
  const [busy, setBusy] = useState(false);
  const acct = me?.accounts.find((a) => a.id === event?.accountId);
  const cal = acct?.calendars.find((c) => c.calId === event?.calendarId);
  // A calendar we can't see is treated as editable, so the API stays the one that refuses.
  const canEdit = !cal || cal.accessRole === "owner" || cal.accessRole === "writer";
  async function toggleDone(e: EventView) {
    setBusy(true);
    try {
      await api(`/api/events/${e.accountId}/${encodeURIComponent(e.calendarId)}/${encodeURIComponent(e.id)}`, "PATCH", { done: !e.done });
      await refresh("/api/events");
      onClose();
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={!!event} onClose={onClose} title="Event">
      {event && (
        <div className="flex flex-col gap-3">
          <p className={`text-lg leading-6 font-semibold break-words ${event.cancelled ? "text-text-3 line-through" : ""}`}>{event.title}</p>
          {event.done && <p><span className="inline-flex items-center gap-1 rounded bg-hover px-1.5 py-0.5 text-xs font-medium text-text-2"><Icon name="check" size={12} />Done</span></p>}
          {event.cancelled && <p><span className="rounded bg-hover px-1.5 py-0.5 text-xs font-medium text-text-2">Cancelled</span></p>}
          <p className="mono text-sm text-text-2">{when(event)}</p>
          {event.meeting && (
            <p className="flex flex-wrap items-center gap-2 text-sm text-text-2">
              <MeetingIcon kind={event.meeting} size={20} /><span>{meetingLabel(event.meeting)}</span>
              {event.meetingUrl && <a href={event.meetingUrl} target="_blank" rel="noopener noreferrer" className="press inline-flex h-7 items-center rounded-control bg-ink px-3 text-xs font-medium text-on-ink">Join</a>}
            </p>
          )}
          {(event.meetingId || event.meetingPass) && (
            <p className="mono flex flex-wrap gap-x-4 gap-y-1 text-sm text-text-2">
              {event.meetingId && <span><span className="text-text-3">ID </span><span className="select-all break-all">{event.meetingId}</span></span>}
              {event.meetingPass && <span><span className="text-text-3">Passcode </span><span className="select-all break-all">{event.meetingPass}</span></span>}
            </p>
          )}
          {event.location && <p className="flex items-start gap-2 text-sm text-text-2"><Icon name="pin" className="mt-0.5 size-4 shrink-0 text-text-3" /><span className="break-words"><Linked text={event.location} /></span></p>}
          {event.description && <p className="text-sm break-words whitespace-pre-line text-text-2"><Linked text={event.description} /></p>}
          <p className="flex items-center gap-2 border-t border-hairline pt-3 text-xs text-text-3">
            <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--acc-${acct?.color ?? 1})` }} />
            <span className="truncate">{cal?.summary ?? "Calendar"}{acct ? ` · ${acct.email}` : ""}</span>
          </p>
          <div className="flex items-center gap-2">
            {canEdit && <Button variant="primary" onClick={() => onEdit(event)}><Icon name="edit" />Edit</Button>}
            {canEdit && !event.cancelled && <Button variant="secondary" disabled={busy} onClick={() => toggleDone(event)}><Icon name="check" />{event.done ? "Mark not done" : "Mark done"}</Button>}
            <Button variant="ghost" onClick={onClose}>Close</Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
