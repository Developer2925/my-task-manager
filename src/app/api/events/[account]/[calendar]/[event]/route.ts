import { route, body, HttpError } from "@/lib/guard";
import { calendarZone, deleteEvent, findAccount, patchEvent } from "@/lib/google";
import { clearAlerts, eventKey, syncAlerts } from "@/lib/alertStore";
import { eventPatch } from "@/lib/schemas";

type P = { account: string; calendar: string; event: string };

async function writable(uid: Parameters<typeof findAccount>[0], p: P) {
  const a = await findAccount(uid, p.account);
  const cal = a.calendars.find((c) => c.calId === p.calendar);
  if (!cal || !["owner", "writer"].includes(cal.accessRole)) throw new HttpError(400, "Calendar is not writable");
  return a;
}

export const PATCH = route<P>(async (req, { uid, params }) => {
  const a = await writable(uid, params);
  const b = await body(req, eventPatch);
  const event = await patchEvent(a, params.calendar, params.event, b);
  // Saved alerts are re-timed whenever the event is saved, so moving an event moves its alerts.
  await syncAlerts(uid, a._id, params.calendar, event, b.alerts, () => calendarZone(a, params.calendar));
  return { event };
});

export const DELETE = route<P>(async (_req, { uid, params }) => {
  const a = await writable(uid, params);
  await deleteEvent(a, params.calendar, params.event);
  await clearAlerts(uid, eventKey(params.account, params.calendar, params.event));
  return { ok: true };
});
