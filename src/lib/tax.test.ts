import { describe, expect, it } from "vitest";
import { DEDUCT_DEFAULTS, estimateDeductions } from "./tax";
import { payPatch } from "./schemas";

describe("estimateDeductions", () => {
  it("matches a real payslip: insurance exact, income tax within 5%", () => {
    // Taxable pay 249,600 + tax-free commute 10,050. Insured base 280,000, health 5.08% (incl. child support 0.115%).
    const x = estimateDeductions(249_600, { ...DEDUCT_DEFAULTS, healthRate: 5.08, employmentRate: 0.5, insuredBase: 280_000, commuteAllowance: 10_050 });
    expect(x.gross).toBe(259_650);
    expect(x.health).toBe(14_224);
    expect(x.pension).toBe(25_620);
    expect(x.employment).toBe(1_298);
    expect(x.social).toBe(41_142);
    expect(x.taxable).toBe(208_458);
    expect(Math.abs(x.incomeTax - 4_630) / 4_630).toBeLessThan(0.05);
    expect(x.net).toBe(259_650 - x.social - x.incomeTax);
  });
  it("without an insured base, insurance follows pay", () => {
    const x = estimateDeductions(400_000, DEDUCT_DEFAULTS);
    expect(x.health).toBe(20_000);
    expect(x.pension).toBe(36_600);
    expect(x.employment).toBe(2_000);
    expect(x.social).toBe(58_600);
    expect(x.taxable).toBe(341_400);
    expect(x.incomeTax).toBe(10_550);
    expect(x.net).toBe(400_000 - x.total);
  });
  it("tax-free commute allowance is paid but not taxed", () => {
    const a = estimateDeductions(300_000, DEDUCT_DEFAULTS);
    const b = estimateDeductions(300_000, { ...DEDUCT_DEFAULTS, commuteAllowance: 10_000 });
    expect(b.gross).toBe(310_000);
    expect(b.incomeTax).toBeLessThanOrEqual(a.incomeTax + 100); // only insurance base moves
  });
  it("adds resident tax after income tax and keeps total consistent", () => {
    const x = estimateDeductions(400_000, { ...DEDUCT_DEFAULTS, residentTax: 15_000 });
    expect(x.residentTax).toBe(15_000);
    expect(x.total).toBe(x.social + x.incomeTax + 15_000);
    expect(x.net).toBe(400_000 - x.total);
  });
  it("pays no income tax on a very small month", () => {
    const x = estimateDeductions(60_000, DEFAULT_ZERO_RESIDENT);
    expect(x.incomeTax).toBe(0);
  });
  it("caps pension at the standard remuneration ceiling", () => {
    const x = estimateDeductions(1_000_000, DEDUCT_DEFAULTS);
    expect(x.pension).toBe(Math.round(650_000 * 0.0915));
  });
  it("each dependent lowers income tax", () => {
    const a = estimateDeductions(400_000, DEDUCT_DEFAULTS).incomeTax;
    const b = estimateDeductions(400_000, { ...DEDUCT_DEFAULTS, dependents: 2 }).incomeTax;
    expect(b).toBeLessThan(a);
  });
  it("zero gross gives all zeros", () => {
    const x = estimateDeductions(0, DEDUCT_DEFAULTS);
    expect(x.net).toBe(0);
    expect(x.total).toBe(0);
  });
});

const DEFAULT_ZERO_RESIDENT = { ...DEDUCT_DEFAULTS, residentTax: 0 };

describe("deduction settings schema", () => {
  it("accepts sane values and rejects out-of-range ones", () => {
    expect(payPatch.safeParse({ healthRate: 4.99, pensionRate: 9.15, employmentRate: 0.55, residentTax: 15000, dependents: 1, insuredBase: 280000 }).success).toBe(true);
    expect(payPatch.safeParse({ healthRate: 60 }).success).toBe(false);
    expect(payPatch.safeParse({ dependents: 1.5 }).success).toBe(false);
    expect(payPatch.safeParse({ residentTax: -1 }).success).toBe(false);
    expect(payPatch.safeParse({ nope: 1 }).success).toBe(false);
  });
});
