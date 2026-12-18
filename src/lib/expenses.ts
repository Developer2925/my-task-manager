// Expenses paid out of pocket that the company pays back.
export const CATEGORIES = [
  { id: "transport", label: "Transport" },
  { id: "meals", label: "Meals" },
  { id: "supplies", label: "Supplies" },
  { id: "lodging", label: "Lodging" },
  { id: "other", label: "Other" },
] as const;
export const EXPENSE_STATUSES = [
  { id: "claim", label: "To claim" },
  { id: "submitted", label: "Submitted" },
  { id: "reimbursed", label: "Reimbursed" },
] as const;
export type ExpenseCategory = (typeof CATEGORIES)[number]["id"];
export type ExpenseStatus = (typeof EXPENSE_STATUSES)[number]["id"];
export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [ExpenseCategory, ...ExpenseCategory[]];
export const EXPENSE_STATUS_IDS = EXPENSE_STATUSES.map((s) => s.id) as [ExpenseStatus, ...ExpenseStatus[]];

export const categoryLabel = (id: string): string => CATEGORIES.find((c) => c.id === id)?.label ?? "Other";
export const statusLabel = (id: string): string => EXPENSE_STATUSES.find((s) => s.id === id)?.label ?? id;
const FLOW: Record<ExpenseStatus, ExpenseStatus> = { claim: "submitted", submitted: "reimbursed", reimbursed: "claim" };
export const nextStatus = (s: ExpenseStatus): ExpenseStatus => FLOW[s];

export function expenseTotals(list: { amount: number; status: ExpenseStatus }[]) {
  const t = { claim: 0, submitted: 0, reimbursed: 0, total: 0, nClaim: 0, nSubmitted: 0, nReimbursed: 0, n: list.length };
  for (const x of list) {
    t.total += x.amount;
    if (x.status === "claim") { t.claim += x.amount; t.nClaim++; }
    else if (x.status === "submitted") { t.submitted += x.amount; t.nSubmitted++; }
    else { t.reimbursed += x.amount; t.nReimbursed++; }
  }
  return t;
}

/** The fields the browser gets. Never the owner id or Mongo internals. */
export const publicExpense = (x: { _id: unknown; date: string; title: string; amount: number; category: string; status: string; note: string }) => ({ _id: String(x._id), date: x.date, title: x.title, amount: x.amount, category: x.category, status: x.status, note: x.note });
