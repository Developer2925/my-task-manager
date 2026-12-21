"use client";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { toast } from "@/components/ui/Toast";
import { api, refresh, useExpenses, useMe } from "@/lib/client/api";
import { cn, money, todayIn } from "@/lib/client/util";
import { monthOf, shiftMonth } from "@/lib/dates";
import { categoryLabel, expenseTotals, nextStatus, statusLabel, type ExpenseStatus } from "@/lib/expenses";
import type { ExpenseView } from "@/lib/types";
import { ExpenseDialog } from "./ExpenseDialog";
import { ExpensesSkeleton } from "@/components/skeleton/ExpensesSkeleton";

type Filter = "all" | ExpenseStatus;
const TONE: Record<ExpenseStatus, string> = { claim: "bg-blocked-t text-blocked", submitted: "bg-doing-t text-doing", reimbursed: "bg-done-t text-done" };
const short = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export function ExpensesView() {
  const { data: me } = useMe();
  const today = todayIn(me?.settings.timeZone);
  const cur = me?.settings.pay?.currency ?? "JPY";
  const [month, setMonth] = useState<string | null>(null);
  const m = month ?? monthOf(today);
  const { data, isLoading } = useExpenses(m);
  const [filter, setFilter] = useState<Filter>("all");
  const [edit, setEdit] = useState<ExpenseView | null>(null);
  const [open, setOpen] = useState(false);
  const all = data?.expenses ?? [];
  const list = filter === "all" ? all : all.filter((x) => x.status === filter);
  const t = expenseTotals(all);
  const label = new Date(`${m}-01T00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const fmt = (n: number) => money(n, cur);
  const openNew = () => { setEdit(null); setOpen(true); };
  const stats = [
    { label: "To claim", value: fmt(t.claim), sub: `${t.nClaim} not submitted yet`, tone: t.claim ? "text-accent-text" : "" },
    { label: "Submitted", value: fmt(t.submitted), sub: `${t.nSubmitted} waiting for the company`, tone: "" },
    { label: "Reimbursed", value: fmt(t.reimbursed), sub: `${t.nReimbursed} paid back`, tone: "" },
    { label: "Month total", value: fmt(t.total), sub: `${t.n} ${t.n === 1 ? "expense" : "expenses"}`, tone: "" },
  ];

  async function advance(x: ExpenseView) {
    try {
      await api(`/api/expenses/${x._id}`, "PATCH", { status: nextStatus(x.status) });
      await refresh("/api/expenses");
    } catch (e) {
      toast((e as Error).message);
    }
  }

  if (!me) return <ExpensesSkeleton />;
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <header className="page-head flex flex-wrap items-center gap-2">
        <h1 className="mr-2 text-2xl leading-[30px] font-semibold max-sm:order-1 max-sm:flex-1">Expenses</h1>
        <div className="flex items-center gap-1 max-sm:order-3 max-sm:w-full">
        <IconButton label="Previous month" onClick={() => setMonth(shiftMonth(m, -1))}><Icon name="left" /></IconButton>
        <span className="min-w-28 text-center text-sm font-semibold sm:min-w-32">{label}</span>
        <IconButton label="Next month" onClick={() => setMonth(shiftMonth(m, 1))}><Icon name="right" /></IconButton>
        </div>
        <div className="ml-auto flex gap-2 max-sm:order-2">
          <a href={`/api/export?kind=expenses&month=${m}`} className="press inline-flex h-9 items-center rounded-control border border-edge bg-surface px-4 text-sm font-medium hover:bg-hover max-md:hidden">Export CSV</a>
          <Button variant="primary" onClick={openNew}><Icon name="plus" />New expense</Button>
        </div>
      </header>
      <dl className="grid grid-cols-2 overflow-hidden rounded-card bg-surface shadow-1 lg:grid-cols-4">
        {stats.map((x, i) => <div key={x.label} className={cn("flex flex-col gap-1 p-4", i % 2 === 1 && "border-l border-hairline", i > 1 && "border-t border-hairline lg:border-t-0", i > 0 && "lg:border-l lg:border-hairline")}><dt className="text-xs leading-4 text-text-2">{x.label}</dt><dd className={cn("mono text-[24px] leading-8 font-semibold sm:text-[30px] sm:leading-9", x.tone)}>{x.value}</dd><dd className="text-xs leading-4 text-text-2">{x.sub}</dd></div>)}
      </dl>
      <Segmented<Filter> label="Status" value={filter} onChange={setFilter} className="w-full self-start sm:w-auto" options={[{ value: "all", label: "All" }, { value: "claim", label: "To claim" }, { value: "submitted", label: "Submitted" }, { value: "reimbursed", label: "Reimbursed" }]} />
      <section aria-label="Expenses" className="overflow-hidden rounded-card bg-surface shadow-1">
        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
            <p className="font-medium">{isLoading ? "Loading" : all.length ? `Nothing ${filter === "claim" ? "to claim" : filter} in ${label}` : `No expenses in ${label}`}</p>
            {!isLoading && !all.length && <><p className="max-w-sm text-sm text-text-2">Log what you paid for work, then move each one to Submitted and Reimbursed as the company pays you back.</p><Button variant="primary" onClick={openNew}><Icon name="plus" />New expense</Button></>}
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-[72px_minmax(0,1fr)_110px_124px_104px] items-center gap-3 px-4 py-3 text-xs text-text-2 md:grid"><span>Date</span><span>Expense</span><span>Category</span><span>Status</span><span className="text-right">Amount</span></div>
            <ul>
              {list.map((x) => (
                <li key={x._id} tabIndex={0} onClick={() => { setEdit(x); setOpen(true); }} onKeyDown={(e) => e.target === e.currentTarget && (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setEdit(x), setOpen(true))}
                  className="grid cursor-pointer grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-t border-hairline px-4 py-3 hover:bg-hover md:grid-cols-[72px_minmax(0,1fr)_110px_124px_104px]">
                  <span className="mono text-xs text-text-2">{short(x.date)}</span>
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{x.title}</span><span className="block truncate text-xs text-text-2"><span className="md:hidden">{categoryLabel(x.category)}{x.note ? " · " : ""}</span>{x.note}</span></span>
                  <span className="hidden md:block"><span className="rounded-full bg-hover px-2 py-1 text-xs leading-4 font-medium text-text-2">{categoryLabel(x.category)}</span></span>
                  <span className="col-start-2 row-start-2 md:col-start-auto md:row-start-auto">
                    <button type="button" onClick={(e) => { e.stopPropagation(); void advance(x); }} aria-label={`${x.title} is ${statusLabel(x.status)}. Mark as ${statusLabel(nextStatus(x.status))}`} title={`Mark as ${statusLabel(nextStatus(x.status))}`} className={cn("press rounded-full px-2 py-1 text-xs leading-4 font-medium", TONE[x.status])}>{statusLabel(x.status)}</button>
                  </span>
                  <span className="mono col-start-3 row-start-1 text-right text-sm font-semibold md:col-start-auto md:row-start-auto">{fmt(x.amount)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <ExpenseDialog expense={edit} open={open} onClose={() => setOpen(false)} today={today} cur={cur} />
    </div>
  );
}
