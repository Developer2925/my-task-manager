import { route, body, HttpError } from "@/lib/guard";
import { WorkDay } from "@/lib/models";
import { workPut } from "@/lib/schemas";
import { DATE_RE } from "@/lib/dates";

type P = { date: string };
const check = (d: string) => {
  if (!DATE_RE.test(d)) throw new HttpError(400, "Bad date");
};

export const PUT = route<P>(async (req, { uid, params }) => {
  check(params.date);
  const b = await body(req, workPut);
  const worked = b.kind === "full" || b.kind === "half";
  const doc = {
    kind: b.kind,
    atOffice: worked ? b.atOffice || b.visits.length > 0 : false,
    commute: worked && (b.atOffice || b.visits.length > 0) ? b.commute : 0,
    visits: worked ? b.visits : [],
    // leave days default to official; a half day may carry a leave on its other half; the rest carry none
    leaveType: b.kind === "leave" ? (b.leaveType ?? "official") : b.kind === "half" ? (b.leaveType ?? null) : null,
    start: worked ? (b.start ?? null) : null,
    end: worked ? (b.end ?? null) : null,
    breakStart: worked ? (b.breakStart ?? null) : null,
    breakEnd: worked ? (b.breakEnd ?? null) : null,
    note: b.note,
  };
  await WorkDay.updateOne({ userId: uid, date: params.date }, { $set: doc, $setOnInsert: { userId: uid, date: params.date } }, { upsert: true });
  return { day: { date: params.date, ...doc } };
});

export const DELETE = route<P>(async (_req, { uid, params }) => {
  check(params.date);
  await WorkDay.deleteOne({ userId: uid, date: params.date });
  return { ok: true };
});
