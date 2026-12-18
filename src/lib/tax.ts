/**
 * Rough Japanese payroll estimate for one month: employee social insurance, withholding tax on the
 * taxable amount (pay minus social insurance), resident tax. For planning only. The real figures come
 * from the payslip (insurance grade tables, the withholding table and the resident tax notice).
 */
export interface DeductCfg {
  healthRate: number; // % of pay, employee share
  pensionRate: number; // % of pay, employee share
  employmentRate: number; // % of pay, employee share
  residentTax: number; // monthly amount from the resident tax notice
  dependents: number; // dependents counted for withholding
  insuredBase: number; // standard monthly remuneration on the insurance notice; 0 = use the month's pay
  commuteAllowance: number; // tax-free travel expenses received this month, taken from the work sheet
}
export const DEDUCT_DEFAULTS: DeductCfg = { healthRate: 5, pensionRate: 9.15, employmentRate: 0.5, residentTax: 0, dependents: 0, insuredBase: 0, commuteAllowance: 0 };

export interface Deductions {
  gross: number; // pay plus tax-free commute allowance
  health: number; pension: number; employment: number; social: number;
  taxable: number; incomeTax: number; residentTax: number; total: number; net: number;
}

const PENSION_CAP = 650_000; // standard monthly remuneration ceiling, pension
const HEALTH_CAP = 1_390_000; // ceiling, health insurance
const BASIC = 480_000;
const PER_DEPENDENT = 380_000;
const SURTAX = 1.021; // special reconstruction income tax

/** Employment income deduction for a yearly salary. */
const salaryDeduction = (y: number) =>
  y <= 1_625_000 ? 650_000 : y <= 1_800_000 ? y * 0.4 - 100_000 : y <= 3_600_000 ? y * 0.3 + 80_000 : y <= 6_600_000 ? y * 0.2 + 440_000 : y <= 8_500_000 ? y * 0.1 + 1_100_000 : 1_950_000;

const BRACKETS: [number, number][] = [[1_950_000, 0.05], [3_300_000, 0.1], [6_950_000, 0.2], [9_000_000, 0.23], [18_000_000, 0.33], [40_000_000, 0.4], [Infinity, 0.45]];
function yearlyTax(taxable: number) {
  let tax = 0;
  let from = 0;
  for (const [to, r] of BRACKETS) {
    if (taxable > from) tax += (Math.min(taxable, to) - from) * r;
    from = to;
  }
  return tax;
}

/**
 * `pay` is the taxable pay for the month. Health and pension follow the insured base (or pay when it is 0),
 * employment insurance follows all pay including the commute allowance, tax follows pay minus social insurance.
 */
export function estimateDeductions(pay: number, c: DeductCfg): Deductions {
  const p = Math.max(0, pay);
  const gross = p > 0 ? p + c.commuteAllowance : 0;
  const base = c.insuredBase > 0 ? c.insuredBase : gross;
  const health = Math.round((Math.min(base, HEALTH_CAP) * c.healthRate) / 100);
  const pension = Math.round((Math.min(base, PENSION_CAP) * c.pensionRate) / 100);
  const employment = Math.round((gross * c.employmentRate) / 100);
  const social = health + pension + employment;
  const taxable = p - social;
  // Withholding logic: treat this month as a typical month, work out the year, then divide by 12.
  const year = p * 12;
  const income = Math.max(0, year - salaryDeduction(year) - social * 12 - BASIC - c.dependents * PER_DEPENDENT);
  const incomeTax = Math.floor((yearlyTax(Math.floor(income / 1000) * 1000) * SURTAX) / 12 / 10) * 10;
  const residentTax = p > 0 ? c.residentTax : 0;
  const total = social + incomeTax + residentTax;
  return { gross, health, pension, employment, social, taxable, incomeTax, residentTax, total, net: gross - total };
}
