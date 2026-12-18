import { route, body, HttpError } from "@/lib/guard";
import { Expense } from "@/lib/models";
import { expenseBody, monthQ } from "@/lib/schemas";
import { publicExpense as pub } from "@/lib/expenses";

export const GET = route(async (req, { uid }) => {
  const m = monthQ.safeParse(new URL(req.url).searchParams.get("month"));
  if (!m.success) throw new HttpError(400, "month must be YYYY-MM");
  const expenses = await Expense.find({ userId: uid, date: { $regex: `^${m.data}-` } }).sort({ date: -1, createdAt: -1 }).limit(500).lean();
  return { expenses: expenses.map(pub) };
});

export const POST = route(async (req, { uid }) => {
  const b = await body(req, expenseBody);
  const x = await Expense.create({ ...b, userId: uid });
  return Response.json({ expense: pub(x) }, { status: 201 });
});
