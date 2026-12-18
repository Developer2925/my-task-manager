"use client";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { DatePicker } from "@/components/ui/DatePicker";
import { Dialog } from "@/components/ui/Dialog";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { api, refresh } from "@/lib/client/api";
import { CATEGORIES, EXPENSE_STATUSES, type ExpenseCategory, type ExpenseStatus } from "@/lib/expenses";
import type { ExpenseView } from "@/lib/types";

export function ExpenseDialog({ expense, open, onClose, today, cur }: { expense: ExpenseView | null; open: boolean; onClose: () => void; today: string; cur: string }) {
  return (
    <Dialog open={open} onClose={onClose} title={expense ? "Edit expense" : "New expense"}>
      <ExpenseForm key={`${open}:${expense?._id ?? "new"}`} expense={expense} onClose={onClose} today={today} cur={cur} />
    </Dialog>
  );
}

function ExpenseForm({ expense, onClose, today, cur }: { expense: ExpenseView | null; onClose: () => void; today: string; cur: string }) {
  const [f, setF] = useState({ date: expense?.date ?? today, title: expense?.title ?? "", amount: expense ? String(expense.amount) : "", category: (expense?.category ?? "transport") as ExpenseCategory, status: (expense?.status ?? "claim") as ExpenseStatus, note: expense?.note ?? "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  async function save() {
    const amount = Number(f.amount);
    if (!f.title.trim()) return setErr("Say what the expense was for.");
    if (!f.amount.trim() || !Number.isFinite(amount) || amount < 0) return setErr("Enter the amount you paid.");
    if (!f.date) return setErr("Pick the date you paid.");
    setBusy(true);
    try {
      const body = { date: f.date, title: f.title.trim(), amount, category: f.category, status: f.status, note: f.note };
      if (expense) await api(`/api/expenses/${expense._id}`, "PATCH", body);
      else await api("/api/expenses", "POST", body);
      await refresh("/api/expenses");
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function del() {
    if (!expense || !window.confirm("Delete this expense? This cannot be undone.")) return;
    try {
      await api(`/api/expenses/${expense._id}`, "DELETE");
      await refresh("/api/expenses");
      onClose();
      toast("Expense deleted");
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); void save(); }} className="flex flex-col gap-4">
      <Field label="What for">{(id) => <Input id={id} value={f.title} maxLength={120} autoFocus onChange={(e) => set("title", e.target.value)} placeholder="Taxi to Clinic B" />}</Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={`Amount (${cur})`}>{(id) => <Input id={id} type="number" inputMode="decimal" min={0} step="any" value={f.amount} onChange={(e) => set("amount", e.target.value)} />}</Field>
        <Field label="Date paid">{(id) => <DatePicker id={id} value={f.date} onChange={(v) => set("date", v)} />}</Field>
        <Field label="Category">{(id) => <Dropdown id={id} value={f.category} onChange={(v) => set("category", v)} options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))} />}</Field>
        <Field label="Status">{(id) => <Dropdown id={id} value={f.status} onChange={(v) => set("status", v)} options={EXPENSE_STATUSES.map((s) => ({ value: s.id, label: s.label }))} />}</Field>
      </div>
      <Field label="Note">{(id) => <Textarea id={id} value={f.note} maxLength={300} onChange={(e) => set("note", e.target.value)} className="min-h-16" />}</Field>
      {err && <p role="alert" className="text-sm text-accent-text">{err}</p>}
      <div className="flex items-center gap-2">
        <Button variant="primary" type="submit" disabled={busy}>{expense ? "Save expense" : "Add expense"}</Button>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        {expense && <Button variant="ghost" className="ml-auto text-accent-text" onClick={del}><Icon name="trash" />Delete</Button>}
      </div>
    </form>
  );
}
