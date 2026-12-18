import type { HydratedDocument, Types } from "mongoose";
import { HttpError } from "./guard";
import { deleteEvent, findAccount, insertEvent, patchEvent } from "./google";
import type { ITask } from "./models";

type Sched = { accountId: string; calendarId: string; allDay: boolean; start: string; end: string; timeZone?: string };

/** Writable calendars only: the calendar must be one of the account's own. */
async function target(uid: Types.ObjectId, s: { accountId: string | Types.ObjectId; calendarId: string }) {
  const a = await findAccount(uid, String(s.accountId));
  const cal = a.calendars.find((c) => c.calId === s.calendarId);
  if (!cal || !["owner", "writer"].includes(cal.accessRole)) throw new HttpError(400, "Calendar is not writable");
  return a;
}

/**
 * Keeps the Google event for a task in step with task.schedule.
 * next === undefined: schedule untouched, only refresh title/notes. null: unlink and delete the event.
 */
export async function syncSchedule(uid: Types.ObjectId, t: HydratedDocument<ITask>, next: Sched | null | undefined): Promise<void> {
  const prev = t.schedule;
  if (next === null) {
    if (prev?.eventId) await target(uid, prev).then((a) => deleteEvent(a, prev.calendarId, prev.eventId!)).catch(() => {});
    t.set("schedule", undefined);
    return;
  }
  const input = (s: Sched) => ({ title: t.title, description: t.notes, allDay: s.allDay, start: s.start, end: s.end, timeZone: s.timeZone, remindMin: t.remindMin, colorId: t.color ?? null });
  if (next) {
    const moved = prev && (String(prev.accountId) !== next.accountId || prev.calendarId !== next.calendarId);
    const a = await target(uid, next);
    if (prev?.eventId && moved) {
      await target(uid, prev).then((pa) => deleteEvent(pa, prev.calendarId, prev.eventId!)).catch(() => {});
    }
    const ev = prev?.eventId && !moved ? await patchEvent(a, next.calendarId, prev.eventId, input(next)) : await insertEvent(a, next.calendarId, input(next));
    t.set("schedule", { ...next, eventId: ev.id });
    return;
  }
  if (prev?.eventId) {
    const a = await target(uid, prev);
    await patchEvent(a, prev.calendarId, prev.eventId, { title: t.title, description: t.notes, remindMin: t.remindMin, colorId: t.color ?? null });
  }
}

export async function dropEvent(uid: Types.ObjectId, t: HydratedDocument<ITask>): Promise<void> {
  const s = t.schedule;
  if (s?.eventId) await target(uid, s).then((a) => deleteEvent(a, s.calendarId, s.eventId!)).catch(() => {});
}
