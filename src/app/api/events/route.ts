import { route, body, HttpError } from "@/lib/guard";
import { Account } from "@/lib/models";
import { findAccount, insertEvent, listEvents, type AppEvent } from "@/lib/google";
import { eventBody } from "@/lib/schemas";
import { DATE_RE } from "@/lib/dates";

// No local copy of events: read live from every selected calendar of every connected account.
export const GET = route(async (req, { uid }) => {
  const q = new URL(req.url).searchParams;
  const from = q.get("from") ?? "";
  const to = q.get("to") ?? "";
  if (!DATE_RE.test(from) || !DATE_RE.test(to) || from > to) throw new HttpError(400, "from/to must be YYYY-MM-DD");
  const accounts = await Account.find({ userId: uid, isDev: false, needsReauth: false });
  const jobs = accounts.flatMap((a) =>
    a.calendars.filter((c) => c.selected).map((c) => listEvents(a, c.calId, from, to).then((e) => ({ e }), (err: Error) => ({ err: { accountId: String(a._id), calendarId: c.calId, message: err.message } }))),
  );
  const res = await Promise.all(jobs);
  return {
    events: res.flatMap((r) => ("e" in r ? r.e : [])) as AppEvent[],
    errors: res.flatMap((r) => ("err" in r ? [r.err] : [])),
  };
});

export const POST = route(async (req, { uid }) => {
  const b = await body(req, eventBody);
  const a = await findAccount(uid, b.accountId);
  const cal = a.calendars.find((c) => c.calId === b.calendarId);
  if (!cal || !["owner", "writer"].includes(cal.accessRole)) throw new HttpError(400, "Calendar is not writable");
  return Response.json({ event: await insertEvent(a, b.calendarId, b) }, { status: 201 });
});
