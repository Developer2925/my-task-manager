"use client";
import { fmtHM } from "@/lib/dates";
import { money } from "@/lib/client/util";
import { roundMoney, type PayCfg, type Summary } from "@/lib/hours";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { estimateDeductions } from "@/lib/tax";

export function PayCard({ sum, cfg, monthLabel, asOf }: { sum: Summary; cfg: PayCfg; monthLabel: string; asOf: string }) {
  const c = cfg.currency;
  const m = (x: number) => money(roundMoney(x, c), c);
  const p = sum.pay;
  const dd = c === "JPY" ? estimateDeductions(p.total, { ...cfg, commuteAllowance: sum.travelToDate }) : null;
  const set = cfg.fixedSalary + cfg.fixedAllowance + cfg.fixedOvertime + cfg.overtime + cfg.night > 0;
  if (!set) return null;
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
        <p className="text-xs text-text-3">{monthLabel}. Fixed pay for the whole month, plus extras to {asOf}. Pay is before tax and insurance{dd ? "; the take-home below is an approximation" : ""}.</p>
      </header>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-4">
        <div><dt className="text-xs text-text-3">Estimated pay</dt><dd className="mono text-2xl font-medium">{m(p.total)}</dd></div>
        {dd && <div><dt className="text-xs text-text-3">Approx. take-home</dt><dd className="mono text-2xl font-medium">{m(dd.net)}</dd><dd className="text-xs text-text-3">after {m(dd.total)} of deductions</dd></div>}
        <div><dt className="text-xs text-text-3">Fixed overtime used</dt><dd className="mono text-2xl font-medium">{fmtHM(p.fixedUsedMin)}</dd><dd className="text-xs text-text-3">of {fmtHM(cfg.fixedOvertimeHours * 60)} included, {fmtHM(p.fixedLeftMin)} left</dd></div>
        <div><dt className="text-xs text-text-3">Travel to date</dt><dd className="mono text-2xl font-medium">{m(sum.travelToDate)}</dd><dd className="text-xs text-text-3">{sum.commuteDays} commute days, {sum.visitDays} with visits. {dd ? "Added tax-free to take-home" : "Not part of pay"}</dd></div>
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
      {dd && (
        <div>
          <h3 className="font-medium">Deductions and take-home</h3>
          <p className="text-xs text-text-3">Rough figures from the rates in <Link href="/settings/work" className="underline underline-offset-2 hover:text-text">Work sheet settings</Link>. Income tax is withholding on the taxable amount (pay minus social insurance). Your payslip is the real number.</p>
          <table className="mt-2 w-full text-sm">
            <tbody>
              <tr className="border-t border-hairline"><td className="py-2.5">Taxable pay</td><td className="w-28 mono text-right">{m(p.total)}</td></tr>
              {sum.travelToDate > 0 && <tr className="border-t border-hairline"><td className="py-2.5">Travel expenses received, tax-free</td><td className="mono text-right">{m(sum.travelToDate)}</td></tr>}
              <tr className="border-t border-hairline"><td className="py-2.5">Health insurance</td><td className="mono text-right">-{m(dd.health)}</td></tr>
              <tr className="border-t border-hairline"><td className="py-2.5">Pension</td><td className="mono text-right">-{m(dd.pension)}</td></tr>
              <tr className="border-t border-hairline"><td className="py-2.5">Employment insurance</td><td className="mono text-right">-{m(dd.employment)}</td></tr>
              <tr className="border-t border-edge font-medium"><td className="py-2.5">Taxable amount</td><td className="mono text-right">{m(dd.taxable)}</td></tr>
              <tr className="border-t border-hairline"><td className="py-2.5">Income tax, withholding</td><td className="mono text-right">-{m(dd.incomeTax)}</td></tr>
              <tr className="border-t border-hairline"><td className="py-2.5">Resident tax</td><td className="mono text-right">{dd.residentTax ? `-${m(dd.residentTax)}` : "Not set"}</td></tr>
              <tr className="border-t border-edge font-medium"><td className="py-2.5">Approx. take-home</td><td className="mono text-right">{m(dd.net)}</td></tr>
            </tbody>
          </table>
        </div>
      )}
      {(sum.places.length > 0 || sum.commuteDays > 0) && (
        <div>
          <h3 className="flex items-center gap-2 font-medium"><Icon name="office" />Travel expenses</h3>
          <p className="text-xs text-text-3">Commute to your regular office and other offices you visited. {dd ? "Paid back tax-free, so it is added to take-home but not taxed." : "Not included in the pay estimate."}</p>
          <table className="mt-2 w-full text-sm">
            <thead><tr className="text-xs text-text-3"><th scope="col" className="py-2 text-left font-normal">Place</th><th scope="col" className="w-24 text-right font-normal">Visits</th><th scope="col" className="w-28 text-right font-normal">Amount</th></tr></thead>
            <tbody>
              {sum.commuteDays > 0 && <tr className="border-t border-hairline"><td className="py-2.5">Commute to regular office</td><td className="mono text-right">{sum.commuteDays}</td><td className="mono text-right">{m(sum.commuteToDate)}</td></tr>}
              {sum.places.map((x) => <tr key={x.place} className="border-t border-hairline"><td className="py-2.5">{x.place}</td><td className="mono text-right">{x.visits}</td><td className="mono text-right">{m(x.expense)}</td></tr>)}
              <tr className="border-t border-edge font-medium"><td className="py-2.5">Total</td><td className="mono text-right">{sum.commuteDays + sum.places.reduce((a, x) => a + x.visits, 0)}</td><td className="mono text-right">{m(sum.travelToDate)}</td></tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
