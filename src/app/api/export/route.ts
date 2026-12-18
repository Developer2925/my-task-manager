import { route, HttpError } from "@/lib/guard";
import { Expense, Task, WorkDay } from "@/lib/models";
import { categoryLabel, publicExpense, statusLabel } from "@/lib/expenses";
import { reasonLabel } from "@/lib/completion";
import { toCsv } from "@/lib/csv";
import { workedMin } from "@/lib/hours";
import { fmtHM, MONTH_RE } from "@/lib/dates";

// GET /api/export?kind=tasks|work|expenses&format=csv|json&month=YYYY-MM (month for work and expenses)
export const GET = route(async (req, { uid }) => {
  const q = new URL(req.url).searchParams;
  const kind = q.get("kind");
  const json = q.get("format") === "json";
  const file = (name: string, text: string, type: string) =>
    new Response(text, { headers: { "content-type": `${type}; charset=utf-8`, "content-disposition": `attachment; filename="${name}"`, "x-content-type-options": "nosniff" } });

  if (kind === "tasks") {
    const tasks = await Task.find({ userId: uid }).sort({ order: 1 }).lean();
    if (json) return file("tasks.json", JSON.stringify(tasks, null, 2), "application/json");
    return file("tasks.csv", toCsv(["title", "status", "priority", "due", "dueTime", "workDate", "labels", "repeat", "completion", "reason", "reasonNote", "notes", "archived"],
      tasks.map((t) => [t.title, t.status, t.priority, t.due, t.dueTime, t.workDate, t.labels.join(";"), t.repeat, t.completion, reasonLabel(t.reason), t.reasonNote, t.notes, t.archivedAt ? "yes" : ""])), "text/csv");
  }
  if (kind === "work") {
    const month = q.get("month") ?? "";
    if (!MONTH_RE.test(month)) throw new HttpError(400, "month must be YYYY-MM");
    const days = await WorkDay.find({ userId: uid, date: { $regex: `^${month}-` } }).sort({ date: 1 }).lean();
    if (json) return file(`work-${month}.json`, JSON.stringify(days, null, 2), "application/json");
    return file(`work-${month}.csv`, toCsv(["date", "kind", "leaveType", "office", "commute", "places", "travel", "start", "end", "breakStart", "breakEnd", "hours", "note"],
      days.map((d) => [d.date, d.kind, d.leaveType, d.atOffice ? "yes" : "no", d.commute ?? 0, (d.visits ?? []).map((v) => v.place).join("; "), (d.commute ?? 0) + (d.visits ?? []).reduce((a, v) => a + v.expense, 0), d.start, d.end, d.breakStart, d.breakEnd, fmtHM(workedMin(d)), d.note])), "text/csv");
  }
  if (kind === "expenses") {
    const month = q.get("month") ?? "";
    if (!MONTH_RE.test(month)) throw new HttpError(400, "month must be YYYY-MM");
    const list = await Expense.find({ userId: uid, date: { $regex: `^${month}-` } }).sort({ date: 1 }).lean();
    if (json) return file(`expenses-${month}.json`, JSON.stringify(list.map(publicExpense), null, 2), "application/json");
    return file(`expenses-${month}.csv`, toCsv(["date", "title", "category", "amount", "status", "note"], list.map((x) => [x.date, x.title, categoryLabel(x.category), x.amount, statusLabel(x.status), x.note])), "text/csv");
  }
  throw new HttpError(400, "kind must be tasks, work or expenses");
});
