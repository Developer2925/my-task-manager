import { route, body, HttpError } from "@/lib/guard";
import { deleteEvent, findAccount, patchEvent } from "@/lib/google";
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
  return { event: await patchEvent(a, params.calendar, params.event, b) };
});

export const DELETE = route<P>(async (_req, { uid, params }) => {
  const a = await writable(uid, params);
  await deleteEvent(a, params.calendar, params.event);
  return { ok: true };
});
