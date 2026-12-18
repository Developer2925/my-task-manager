"use client";
import Link from "next/link";
import { fmtHM } from "@/lib/dates";
import { money } from "@/lib/client/util";
import { roundMoney, type PayCfg, type Summary } from "@/lib/hours";
import { Icon } from "@/components/ui/Icon";

export function PayCard({ sum, cfg, monthLabel, asOf }: { sum: Summary; cfg: PayCfg; monthLabel: string; asOf: string }) {
  const c = cfg.currency;
  const m = (x: number) => money(roundMoney(x, c), c);
  const p = sum.pay;
  const set = cfg.fixedSalary + cfg.fixedAllowance + cfg.fixedOvertime + cfg.overtime + cfg.night > 0;
  if (!set)
    return (
      <section className="rounded-card bg-surface p-5 shadow-1" aria-label="Pay">
        <h2 className="font-semibold">Pay</h2>
        <p className="mt-1 text-sm text-text-2">Type in your salary structure and this month&apos;s pay shows up here.</p>
        <Link href="/settings#pay" className="press mt-3 inline-flex h-9 items-center gap-2 rounded-control border border-edge px-4 text-sm font-medium hover:bg-hover">Set up pay</Link>
      </section>
    );
  const rows: { label: string; hours?: string; rate?: string; amount: string; muted?: boolean }[] = [
    { label: "Fixed salary", amount: m(cfg.fixedSalary) },
    ...(cfg.fixedAllowance ? [{ label: "Fixed allowance", amount: m(cfg.fixedAllowance) }] : []),
    { label: `Fixed overtime, ${fmtHM(cfg.fixedOvertimeHours * 60)} included`, hours: `${fmtHM(p.fixedUsedMin)} used`, amount: m(cfg.fixedOvertime) },
    { label: "Overtime beyond fixed", hours: fmtHM(p.extraOvertimeMin), rate: m(cfg.overtime), amount: m(p.extraOvertimePay) },
    { label: `Late-night overtime beyond fixed, from ${cfg.nightStart}`, hours: fmtHM(p.extraNightMin), rate: m(cfg.night), amount: m(p.extraNightPay) },
    ...(p.unpaidLeaveMin ? [{ label: "Unofficial leave deduction", hours: fmtHM(p.unpaidLeaveMin), rate: m(cfg.unpaidDeduction), amount: `-${m(p.deduction)}` }] : []),
    ...(p.paidLeaveMin ? [{ label: "Official leave, inside fixed salary", hours: fmtHM(p.paidLeaveMin), amount: "included", muted: true }] : []),
  ];
  return (
    <section className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-1" aria-label="Pay">
      <header>
        <h2 className="font-semibold">Pay</h2>
        <p className="text-xs text-text-3">{monthLabel}. Fixed pay for the whole month, plus extras to {asOf}. Estimate before tax and insurance.</p>
      </header>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-4">
        <div><dt className="text-xs text-text-3">Estimated pay</dt><dd className="mono text-2xl font-medium">{m(p.total)}</dd></div>
        <div><dt className="text-xs text-text-3">Fixed overtime used</dt><dd className="mono text-2xl font-medium">{fmtHM(p.fixedUsedMin)}</dd><dd className="text-xs text-text-3">of {fmtHM(cfg.fixedOvertimeHours * 60)} included, {fmtHM(p.fixedLeftMin)} left</dd></div>
        <div><dt className="text-xs text-text-3">Travel to date</dt><dd className="mono text-2xl font-medium">{m(sum.travelToDate)}</dd><dd className="text-xs text-text-3">{sum.visitDays} days with visits. Not part of pay</dd></div>
      </dl>
      <div className="overflow-x-auto"><table className="w-full min-w-[34rem] text-sm">
        <thead><tr className="text-xs text-text-3"><th scope="col" className="py-2 text-left font-normal">Item</th><th scope="col" className="w-24 text-right font-normal">Hours</th><th scope="col" className="w-28 text-right font-normal">Per hour</th><th scope="col" className="w-28 text-right font-normal">Amount</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className={`border-t border-hairline ${r.muted ? "text-text-3" : ""}`}><td className="py-2.5">{r.label}</td><td className="mono text-right">{r.hours ?? ""}</td><td className="mono text-right">{r.rate ?? ""}</td><td className="mono text-right">{r.amount}</td></tr>
          ))}
          <tr className="border-t border-edge font-medium"><td className="py-2.5">Total</td><td /><td /><td className="mono text-right">{m(p.total)}</td></tr>
        </tbody>
      </table></div>
      {sum.places.length > 0 && (
        <div>
          <h3 className="flex items-center gap-2 font-medium"><Icon name="office" />Travel expenses</h3>
          <p className="text-xs text-text-3">Offices and locations you visited. Not included in the pay estimate.</p>
          <table className="mt-2 w-full text-sm">
            <thead><tr className="text-xs text-text-3"><th scope="col" className="py-2 text-left font-normal">Place</th><th scope="col" className="w-24 text-right font-normal">Visits</th><th scope="col" className="w-28 text-right font-normal">Amount</th></tr></thead>
            <tbody>
              {sum.places.map((x) => <tr key={x.place} className="border-t border-hairline"><td className="py-2.5">{x.place}</td><td className="mono text-right">{x.visits}</td><td className="mono text-right">{m(x.expense)}</td></tr>)}
              <tr className="border-t border-edge font-medium"><td className="py-2.5">Total</td><td className="mono text-right">{sum.places.reduce((a, x) => a + x.visits, 0)}</td><td className="mono text-right">{m(sum.travelToDate)}</td></tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
