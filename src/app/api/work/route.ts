import { route, HttpError } from "@/lib/guard";
import { WorkDay } from "@/lib/models";
import { monthQ } from "@/lib/schemas";
import { shiftMonth } from "@/lib/dates";

const pick = (d: InstanceType<typeof WorkDay>) => ({ date: d.date, kind: d.kind, atOffice: d.atOffice, commute: d.commute ?? 0, leaveType: d.leaveType ?? null, visits: (d.visits ?? []).map((v) => ({ id: v.id, place: v.place, expense: v.expense })), start: d.start ?? null, end: d.end ?? null, breakStart: d.breakStart ?? null, breakEnd: d.breakEnd ?? null, note: d.note });

// One call returns the month and the previous month, so the browser can compute every summary.
export const GET = route(async (req, { uid }) => {
  const m = monthQ.safeParse(new URL(req.url).searchParams.get("month"));
  if (!m.success) throw new HttpError(400, "month must be YYYY-MM");
  const prev = shiftMonth(m.data, -1);
  const rows = await WorkDay.find({ userId: uid, date: { $gte: `${prev}-01`, $lte: `${m.data}-31` } }).sort({ date: 1 });
  const all = rows.map(pick);
  return { month: m.data, days: all.filter((d) => d.date.startsWith(m.data)), prevDays: all.filter((d) => d.date.startsWith(prev)) };
});
