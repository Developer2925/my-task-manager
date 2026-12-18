import { route, body, HttpError } from "@/lib/guard";
import { Expense } from "@/lib/models";
import { expensePatch } from "@/lib/schemas";
import { publicExpense } from "@/lib/expenses";

type P = { id: string };
const bad = (id: string) => !/^[a-f0-9]{24}$/.test(id);

export const PATCH = route<P>(async (req, { uid, params }) => {
  if (bad(params.id)) throw new HttpError(404, "Expense not found");
  const x = await Expense.findOne({ _id: params.id, userId: uid });
  if (!x) throw new HttpError(404, "Expense not found");
  const b = await body(req, expensePatch);
  for (const [k, v] of Object.entries(b)) if (v !== undefined) x.set(k, v);
  await x.save();
  return { expense: publicExpense(x) };
});

export const DELETE = route<P>(async (_req, { uid, params }) => {
  if (bad(params.id)) throw new HttpError(404, "Expense not found");
  const r = await Expense.deleteOne({ _id: params.id, userId: uid });
  if (!r.deletedCount) throw new HttpError(404, "Expense not found");
  return { ok: true };
});
