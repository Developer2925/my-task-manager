"use client";
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { DatePicker } from "@/components/ui/DatePicker";
import { TimePicker } from "@/components/ui/TimePicker";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input, Textarea, Toggle } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { ColorPicker } from "@/components/ui/ColorPicker";
import { Segmented } from "@/components/ui/Segmented";
import { api, refresh, useMe } from "@/lib/client/api";
import { cn, endAfterStartDate, endAfterStartTime, splitLinks, zoneOf } from "@/lib/client/util";
import { fromWire, timesError, toWire } from "@/lib/eventTime";
import type { Meeting } from "@/lib/eventProps";
import type { EventView, Me } from "@/lib/types";
import { MEETING_OPTIONS, MeetingIcon } from "./Meeting";
import { AlertSection } from "./AlertSection";
import { fromAlerts, OFF, toAlerts, type AlertForm } from "@/lib/alertForm";

const writable = (r: string) => r === "owner" || r === "writer";

export interface EventPreset { date: string; endDate?: string; allDay?: boolean; start?: string; end?: string }

type Form = { colorId: string | null; title: string; accountId: string; calendarId: string; allDay: boolean; sDate: string; eDate: string; sTime: string; eTime: string; location: string; description: string; meeting: Meeting | null; meetingUrl: string; meetingId: string; meetingPass: string; cancelled: boolean; done: boolean; hostOther: boolean; alerts: AlertForm };

function initForm(me: Me, event: EventView | null, preset?: EventPreset): Form {
  if (event)
    return {
      colorId: event.colorId ?? null, title: event.title, accountId: event.accountId, calendarId: event.calendarId, ...fromWire(event),
      location: event.location, description: event.description,
      meeting: event.meeting ?? null, meetingUrl: event.meeting === "teams" || event.meeting === "zoom" || (event.meeting === "meet" && event.hostOther) ? (event.meetingUrl ?? "") : "", hostOther: !!event.hostOther,
      meetingId: event.meetingId ?? "", meetingPass: event.meetingPass ?? "", cancelled: !!event.cancelled, done: !!event.done, alerts: fromAlerts(event.alerts),
    };
  const acc = me.primaryAccountId ?? me.accounts[0]?.id ?? "";
  const cal = me.accounts.find((a) => a.id === acc)?.calendars.find((c) => c.primary && writable(c.accessRole))?.calId ?? "";
  return { colorId: null, title: "", accountId: acc, calendarId: cal, allDay: preset?.allDay ?? false, sDate: preset?.date ?? "", eDate: preset?.endDate ?? preset?.date ?? "", sTime: preset?.start ?? "09:00", eTime: preset?.end ?? "10:00", location: "", description: "", meeting: null, meetingUrl: "", meetingId: "", meetingPass: "", cancelled: false, done: false, hostOther: false, alerts: OFF };
}

export function EventDialog({ event, preset, open, onClose }: { event: EventView | null; preset?: EventPreset; open: boolean; onClose: () => void }) {
  const { data: me } = useMe();
  return (
    <Dialog open={open} onClose={onClose} title={event ? "Edit event" : "New event"}>
      {me && <EventForm key={`${open}:${event?.id ?? "new"}:${preset?.date ?? ""}${preset?.endDate ?? ""}${preset?.start ?? ""}`} me={me} event={event} preset={preset} onClose={onClose} />}
    </Dialog>
  );
}

function EventForm({ me, event, preset, onClose }: { me: Me; event: EventView | null; preset?: EventPreset; onClose: () => void }) {
  const [f, setF] = useState<Form>(() => initForm(me, event, preset));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const acct = me.accounts.find((a) => a.id === f.accountId);
  const cals = (acct?.calendars ?? []).filter((c) => writable(c.accessRole));
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  async function save() {
    if (!f.title.trim()) return setErr("Give the event a title.");
    if (!event && (!f.accountId || !f.calendarId)) return setErr("Pick the account and calendar this event goes on.");
    if (!f.sDate || !f.eDate) return setErr("Pick a date.");
    const bad = timesError(f);
    if (bad) return setErr(bad);
    const linked = !!f.meeting && f.meeting !== "person";
    // Meet hosted by me has no link field: the link is created on save (or the existing one is kept).
    const typed = f.meeting === "teams" || f.meeting === "zoom" || (f.meeting === "meet" && f.hostOther);
    const url = typed ? f.meetingUrl.trim() : "";
    if (linked && url && !/^https:\/\/\S+$/.test(url)) return setErr("The meeting link must start with https://");
    const al = toAlerts(f.alerts);
    if (al.error) return setErr(al.error);
    const t = toWire(f);
    const time = t.allDay ? { allDay: true, start: t.start, end: t.end } : { allDay: false, start: t.start, end: t.end, timeZone: zoneOf(me?.settings.timeZone) };
    // Meet: the link already on the event is passed back, so saving never asks Google for a second one.
    const common = { colorId: f.colorId, title: f.title.trim(), location: f.location, description: f.description, ...time, timeUnset: t.timeUnset, cancelled: f.cancelled, done: f.done, alerts: al.alerts, meeting: f.meeting, meetingId: linked ? f.meetingId.trim() || null : null, meetingPass: linked ? f.meetingPass.trim() || null : null, hostOther: f.meeting === "meet" && f.hostOther, meetingUrl: !linked ? null : typed ? url || null : event && !event.hostOther ? (event.meetingUrl ?? null) : null };
    setBusy(true);
    try {
      if (event) await api(`/api/events/${event.accountId}/${encodeURIComponent(event.calendarId)}/${encodeURIComponent(event.id)}`, "PATCH", common);
      else await api("/api/events", "POST", { accountId: f.accountId, calendarId: f.calendarId, ...common });
      await refresh("/api/events");
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function del() {
    if (!event || !window.confirm("Delete this event from Google Calendar? This cannot be undone.")) return;
    try {
      await api(`/api/events/${event.accountId}/${encodeURIComponent(event.calendarId)}/${encodeURIComponent(event.id)}`, "DELETE");
      await refresh("/api/events");
      onClose();
      toast("Event deleted");
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <>
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <Field label="Title">{(id) => <Input id={id} value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={300} />}</Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Account" hint={event ? "Fixed once created" : undefined}>{(id) => (
            <Dropdown id={id} value={f.accountId} disabled={!!event} onChange={(v) => { const a = me.accounts.find((x) => x.id === v); setF((x) => ({ ...x, accountId: v, calendarId: a?.calendars.find((c) => c.primary && writable(c.accessRole))?.calId ?? "" })); }} options={me.accounts.map((a) => ({ value: a.id, label: `${a.email}${a.id === me.primaryAccountId ? " (primary)" : ""}` }))} />)}</Field>
          <Field label="Calendar">{(id) => (
            <Dropdown id={id} value={f.calendarId} disabled={!!event} onChange={(v) => set("calendarId", v)} options={[
              ...(event && !cals.some((c) => c.calId === f.calendarId) ? [{ value: f.calendarId, label: f.calendarId }] : []),
              ...(!event && !f.calendarId ? [{ value: "", label: "Choose" }] : []),
              ...cals.map((c) => ({ value: c.calId, label: c.summary })),
            ]} />)}</Field>
        </div>
        <div className="flex items-center gap-2"><Toggle checked={f.allDay} onChange={(v) => set("allDay", v)} label="All day" /><span className="text-sm">All day</span></div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts">{(id) => <DatePicker id={id} value={f.sDate} onChange={(v) => setF((x) => { const e = endAfterStartDate(x.sDate, x.eDate, v); return { ...x, sDate: v, eDate: e < v ? v : e }; })} />}</Field>
          {!f.allDay ? <Field label="Start time">{(id) => <TimePicker clearable id={id} value={f.sTime} onChange={(v) => setF((x) => ({ ...x, sTime: v, eTime: endAfterStartTime(x.sTime, x.eTime, v, x.sDate === x.eDate) }))} />}</Field> : <span />}
          <Field label="Ends">{(id) => <DatePicker id={id} value={f.eDate} min={f.sDate} onChange={(v) => set("eDate", v)} />}</Field>
          {!f.allDay ? <Field label="End time">{(id) => <TimePicker clearable id={id} value={f.eTime} onChange={(v) => set("eTime", v)} />}</Field> : <span />}
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2"><Toggle checked={!!f.meeting} onChange={(v) => set("meeting", v ? "meet" : null)} label="Meeting" /><span className="text-sm">Meeting</span></div>
          {f.meeting && (
            <>
              <div role="radiogroup" aria-label="Meeting type" className="grid grid-cols-2 gap-2">
                {MEETING_OPTIONS.map((o) => (
                  <button key={o.id} type="button" role="radio" aria-checked={f.meeting === o.id} onClick={() => set("meeting", o.id)} className={cn("press flex h-10 items-center gap-2 rounded-control border px-3 text-left text-sm pointer-coarse:h-11", f.meeting === o.id ? "border-text bg-hover font-medium" : "border-edge bg-surface hover:bg-hover")}>
                    <MeetingIcon kind={o.id} size={20} /><span className="truncate">{o.label}</span>
                  </button>
                ))}
              </div>
              {f.meeting === "meet" && (
                <div className="flex flex-col gap-1.5"><p className="text-xs font-medium text-text-2">Host</p>
                  <Segmented<"me" | "other"> label="Meeting host" value={f.hostOther ? "other" : "me"} onChange={(v) => set("hostOther", v === "other")} options={[{ value: "me", label: "Me" }, { value: "other", label: "Someone else" }]} />
                </div>
              )}
              {(f.meeting === "teams" || f.meeting === "zoom" || (f.meeting === "meet" && f.hostOther)) && <Field label="Meeting link" hint="Optional. Paste the invite link, it is shown on the event.">{(id) => <Input id={id} type="url" inputMode="url" placeholder="https://" value={f.meetingUrl} onChange={(e) => set("meetingUrl", e.target.value)} maxLength={500} />}</Field>}
              {f.meeting !== "person" && (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Meeting ID">{(id) => <Input id={id} autoComplete="off" value={f.meetingId} onChange={(e) => set("meetingId", e.target.value)} maxLength={64} />}</Field>
                  <Field label="Passcode">{(id) => <Input id={id} autoComplete="off" data-1p-ignore value={f.meetingPass} onChange={(e) => set("meetingPass", e.target.value)} maxLength={64} />}</Field>
                </div>
              )}
              {f.meeting === "meet" && !f.hostOther && <p className="text-xs text-text-3">{event?.meetingUrl && !event.hostOther ? "This event already has a Google Meet link." : "A Google Meet link is created when you save."}</p>}
              {f.meeting === "person" && <p className="text-xs text-text-3">Add the place in Location.</p>}
            </>
          )}
        </div>
        {event && <div className="flex items-center gap-2"><Toggle checked={f.done} onChange={(v) => setF((x) => ({ ...x, done: v, cancelled: v ? false : x.cancelled }))} label="Done" /><span className="text-sm">Done</span><span className="text-xs text-text-3">Marks the event as finished.</span></div>}
        {event && <div className="flex items-center gap-2"><Toggle checked={f.cancelled} onChange={(v) => setF((x) => ({ ...x, cancelled: v, done: v ? false : x.done }))} label="Cancelled" /><span className="text-sm">Cancelled</span><span className="text-xs text-text-3">Stays on the calendar, struck through.</span></div>}
        <AlertSection value={f.alerts} onChange={(v) => set("alerts", v)} email={acct?.email} />
        <div className="flex flex-col gap-1.5"><p className="text-xs font-medium text-text-2">Colour</p><ColorPicker custom label="Event colour" value={f.colorId} onChange={(v) => set("colorId", v)} defaultColor={acct?.color ?? 1} /><p className="text-xs text-text-3">Saved to Google Calendar. Without one, the account colour is used. A custom colour shows in this app only; Google Calendar itself keeps its default.</p></div>
        <Field label="Location" hint="Optional.">{(id) => <Input id={id} value={f.location} onChange={(e) => set("location", e.target.value)} maxLength={300} />}</Field>
        <Field label="Description" hint="Optional.">{(id) => <Textarea id={id} value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={5000} />}</Field>
        {splitLinks(f.description).some((x) => x.url) && (
          <p className="-mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-3">Links:{splitLinks(f.description).filter((x) => x.url).map((x, i) => <a key={i} href={x.url} target="_blank" rel="noopener noreferrer" className="max-w-full truncate text-accent-text underline underline-offset-2 hover:opacity-80">{x.text.replace(/^https?:\/\//, "")}</a>)}</p>
        )}
        {acct?.isDev && <p className="text-xs text-text-3">The local dev account has no Google calendar, so saving will be refused. Connect a real account in Settings.</p>}
        {err && <p role="alert" className="text-sm text-accent-text">{err}</p>}
        <div className="flex items-center gap-2">
          <Button variant="primary" type="submit" disabled={busy}>{event ? "Save event" : "Create event"}</Button>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          {event && <Button variant="ghost" className="ml-auto text-accent-text" onClick={del}><Icon name="trash" />Delete</Button>}
        </div>
      </form>
    </>
  );
}
