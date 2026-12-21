import { daysInMonth, monthOf, shiftMonth, toMin } from "./dates";
import { DEDUCT_DEFAULTS, type DeductCfg } from "./tax";

export type DayKind = "full" | "half" | "leave" | "holiday" | "off";
/** official = paid leave, unofficial = unpaid leave. */
export type LeaveType = "official" | "unofficial";

export interface DayLike {
  date: string;
  kind: DayKind;
  /** kind "leave": the whole day. kind "half": the other half of the day. Default for "leave" is official. */
  leaveType?: LeaveType | null;
  atOffice?: boolean;
  visits?: { place: string; expense: number }[];
  /** Fare of the regular trip to the usual office (round trip). Counted only on office days. */
  commute?: number;
  start?: string | null;
  end?: string | null;
  breakStart?: string | null;
  breakEnd?: string | null;
}

/**
 * Salary structure, every amount typed in by the user (0 = not set):
 *   fixedSalary + fixedAllowance + fixedOvertime (covers `fixedOvertimeHours` of overtime, paid even if unused)
 *   + overtime beyond that, paid per minute at `overtime` (normal) or `night` (late-night) per hour
 *   - `unpaidDeduction` per hour of unofficial leave.
 */
export interface PayCfg extends DeductCfg {
  currency: string;
  fixedSalary: number;
  fixedAllowance: number; // fixed monthly allowance, paid in full
  fixedOvertime: number; // amount for the fixed overtime block
  fixedOvertimeHours: number; // hours the block covers (default 20)
  overtime: number; // per hour, beyond the fixed block
  night: number; // per hour, late-night overtime beyond the fixed block
  nightStart: string; // default "22:00"
  nightEnd: string; // default "05:00"
  unpaidDeduction: number; // per hour of unofficial leave, 0 = no deduction
  fixedCoversNight: boolean; // late-night overtime also counts toward the fixed hours
}
export const NO_PAY: PayCfg = {
  currency: "JPY", fixedSalary: 0, fixedAllowance: 0, fixedOvertime: 0, fixedOvertimeHours: 20, overtime: 0, night: 0,
  nightStart: "22:00", nightEnd: "05:00", unpaidDeduction: 0, fixedCoversNight: true, ...DEDUCT_DEFAULTS,
};

type Seg = [number, number];

/** Work segments (break removed) in minutes from midnight of the start day. */
function segments(d: Pick<DayLike, "kind" | "start" | "end" | "breakStart" | "breakEnd">): Seg[] {
  if (d.kind === "leave" || d.kind === "holiday" || d.kind === "off") return [];
  if (!d.start || !d.end) return [];
  const s = toMin(d.start);
  let e = toMin(d.end);
  if (e <= s) e += 1440; // overnight
  if (d.breakStart && d.breakEnd) {
    let bs = toMin(d.breakStart);
    let be = toMin(d.breakEnd);
    if (bs < s) bs += 1440;
    if (be <= bs) be += 1440;
    const cs = Math.min(Math.max(bs, s), e);
    const ce = Math.min(Math.max(be, s), e);
    return ([[s, cs], [ce, e]] as Seg[]).filter(([a, b]) => b > a);
  }
  return [[s, e]];
}

const len = (segs: Seg[]) => segs.reduce((a, [x, y]) => a + (y - x), 0);

/** Minutes worked in one day. Single source of truth for all hour maths. */
export function workedMin(d: Omit<DayLike, "date">): number {
  return len(segments(d));
}

type Clock = { start?: string | null; end?: string | null; breakStart?: string | null; breakEnd?: string | null };

/** A day still open counts up to `now`; a break still running counts as break until `now`. */
export function liveEnd<T extends Clock>(d: T, now: string): T {
  if (!d.start || d.end) return d;
  const end = now > d.start ? now : d.start;
  return { ...d, end, breakEnd: d.breakStart && !d.breakEnd ? end : d.breakEnd };
}

/** What the break button does next. null = no button (not clocked in, clocked out, or the one break is done). */
export function breakStep(d: Clock, now: string): { breakStart: string | null; breakEnd: string | null; msg: string } | null {
  if (!d.start || d.end || d.breakEnd) return null;
  if (!d.breakStart) return { breakStart: now, breakEnd: null, msg: `Break started at ${now}` };
  if (now <= d.breakStart) return { breakStart: null, breakEnd: null, msg: "Break cancelled" };
  return { breakStart: d.breakStart, breakEnd: now, msg: `Break ended at ${now}` };
}

export interface DayBreakdown {
  workedMin: number;
  regularMin: number;
  overtimeMin: number; // beyond the day's threshold, outside the night window
  nightMin: number; // beyond the threshold, inside the night window
  paidLeaveMin: number;
  unpaidLeaveMin: number;
}

/** Leave minutes in the day: full leave = a target day, half day + leave = half a target day. */
function leaveMin(d: Pick<DayLike, "kind" | "leaveType">, target: number): { paid: number; unpaid: number } {
  let m = 0;
  let type: LeaveType | null | undefined = d.leaveType;
  if (d.kind === "leave") {
    m = target;
    type ??= "official";
  } else if (d.kind === "half" && type) {
    m = target / 2;
  }
  return type === "official" ? { paid: m, unpaid: 0 } : { paid: 0, unpaid: type === "unofficial" ? m : 0 };
}

const overlap = (a: Seg, b: Seg) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]));

/**
 * Splits a day into regular, overtime and night-overtime minutes.
 * Overtime = work beyond the day's threshold (full: target, half: target/2), counted from the end of the shift.
 * Night = overtime minutes inside [nightStart, nightEnd) of any clock day the shift touches.
 */
export function breakdown(d: Omit<DayLike, "date">, target: number, cfg: Pick<PayCfg, "nightStart" | "nightEnd"> = NO_PAY): DayBreakdown {
  const segs = segments(d);
  const worked = len(segs);
  let remaining = d.kind === "half" ? target / 2 : target;
  const ot: Seg[] = [];
  for (const [a, b] of segs) {
    const l = b - a;
    if (remaining >= l) remaining -= l;
    else {
      ot.push([a + remaining, b]);
      remaining = 0;
    }
  }
  const ns = toMin(cfg.nightStart);
  const ne = toMin(cfg.nightEnd);
  const windows: Seg[] = ns > ne ? [[0, ne], [ns, 1440 + ne], [1440 + ns, 2880 + ne]] : [];
  const nightMin = ot.reduce((a, s) => a + windows.reduce((x, w) => x + overlap(s, w), 0), 0);
  const overtimeAll = len(ot);
  const lv = leaveMin(d, target);
  return {
    workedMin: worked,
    regularMin: worked - overtimeAll,
    overtimeMin: overtimeAll - nightMin,
    nightMin,
    paidLeaveMin: lv.paid,
    unpaidLeaveMin: lv.unpaid,
  };
}

export interface PayTotals {
  regularMin: number;
  overtimeMin: number; // normal overtime worked
  nightMin: number; // late-night overtime worked
  paidLeaveMin: number;
  unpaidLeaveMin: number;
  fixedUsedMin: number; // overtime absorbed by the fixed block
  fixedLeftMin: number; // fixed block not yet used
  extraOvertimeMin: number; // paid per minute beyond the block
  extraNightMin: number;
  fixedSalary: number;
  fixedAllowance: number;
  fixedOvertime: number;
  extraOvertimePay: number;
  extraNightPay: number;
  deduction: number;
  variable: number; // extra pay minus deduction
  total: number; // unrounded, major currency unit
}

/**
 * Overtime fills the fixed block first, in date order (normal before late-night within a day).
 * Only minutes beyond the block are paid, each minute at its own rate (25 min = 25/60 h).
 * Minutes are summed first and multiplied once; nothing is rounded here.
 */
export function payOf(days: DayLike[], upTo: string, target: number, cfg: PayCfg): PayTotals {
  const t: PayTotals = {
    regularMin: 0, overtimeMin: 0, nightMin: 0, paidLeaveMin: 0, unpaidLeaveMin: 0, fixedUsedMin: 0, fixedLeftMin: 0,
    extraOvertimeMin: 0, extraNightMin: 0, fixedSalary: cfg.fixedSalary, fixedAllowance: cfg.fixedAllowance, fixedOvertime: cfg.fixedOvertime,
    extraOvertimePay: 0, extraNightPay: 0, deduction: 0, variable: 0, total: 0,
  };
  let bucket = Math.max(0, cfg.fixedOvertimeHours) * 60;
  for (const d of [...days].sort((a, b) => a.date.localeCompare(b.date))) {
    if (d.date > upTo) continue;
    const b = breakdown(d, target, cfg);
    t.regularMin += b.regularMin;
    t.overtimeMin += b.overtimeMin;
    t.nightMin += b.nightMin;
    t.paidLeaveMin += b.paidLeaveMin;
    t.unpaidLeaveMin += b.unpaidLeaveMin;
    const coverN = Math.min(bucket, b.overtimeMin);
    bucket -= coverN;
    t.fixedUsedMin += coverN;
    t.extraOvertimeMin += b.overtimeMin - coverN;
    const coverNight = cfg.fixedCoversNight ? Math.min(bucket, b.nightMin) : 0;
    bucket -= coverNight;
    t.fixedUsedMin += coverNight;
    t.extraNightMin += b.nightMin - coverNight;
  }
  t.fixedLeftMin = bucket;
  t.extraOvertimePay = (t.extraOvertimeMin * cfg.overtime) / 60;
  t.extraNightPay = (t.extraNightMin * cfg.night) / 60;
  t.deduction = (t.unpaidLeaveMin * cfg.unpaidDeduction) / 60;
  t.variable = t.extraOvertimePay + t.extraNightPay - t.deduction;
  t.total = cfg.fixedSalary + cfg.fixedAllowance + cfg.fixedOvertime + t.variable;
  return t;
}

/** Round to the currency's own decimals (JPY 0, USD 2). */
export function roundMoney(x: number, currency: string): number {
  let digits = 2;
  try {
    digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {}
  const f = 10 ** digits;
  return Math.round(x * f) / f;
}

/** Travel expense of one day: the regular commute plus the sum of its visits. */
export const travelOf = (d: Pick<DayLike, "visits" | "commute">): number => (d.commute ?? 0) + (d.visits ?? []).reduce((a, v) => a + v.expense, 0);

export interface Summary {
  month: string;
  throughDay: number; // days counted so far in the month
  totalMin: number; // whole month as entered
  toDateMin: number; // through `today` (or month end when past)
  prevToDateMin: number; // last month, same point
  prevTotalMin: number;
  deltaMin: number; // toDate - prevToDate
  daysWorked: number;
  officeDays: number;
  avgMin: number; // per worked day
  expectedMin: number; // target * (full + half/2) worked so far
  vsTargetMin: number;
  byWeekday: number[]; // Mon..Sun minutes
  pay: PayTotals; // through the same point
  payPrev: PayTotals; // last month, same point
  payMonth: PayTotals; // every day entered in the month
  travelToDate: number; // travel expenses through the same point
  travelPrev: number;
  travelMonth: number; // every day entered in the month
  commuteToDate: number; // regular commute through the same point
  commuteDays: number; // days with a commute through the same point
  visitDays: number; // days with at least one visit, through the same point
  places: { place: string; visits: number; expense: number }[]; // through the same point, most visited first
}

const sum = (days: DayLike[], upTo: string) =>
  days.filter((d) => d.date <= upTo).reduce((a, d) => a + workedMin(d), 0);

/**
 * Same-point comparison: this month through day N vs last month through min(N, daysInLastMonth).
 * `today` is "YYYY-MM-DD" in the user's time zone.
 */
export function summarize(args: {
  month: string;
  days: DayLike[];
  prevDays: DayLike[];
  today: string;
  targetDailyMin: number;
  pay?: PayCfg;
}): Summary {
  const { month, days, prevDays, today, targetDailyMin } = args;
  const cfg = args.pay ?? NO_PAY;
  const len = daysInMonth(month);
  const tm = monthOf(today);
  const through = tm === month ? Number(today.slice(8)) : tm > month ? len : 0;
  const upTo = `${month}-${String(through).padStart(2, "0")}`;
  const prev = shiftMonth(month, -1);
  const prevThrough = Math.min(through, daysInMonth(prev));
  const prevUpTo = `${prev}-${String(prevThrough).padStart(2, "0")}`;

  const counted = days.filter((d) => d.date <= upTo);
  const worked = counted.filter((d) => workedMin(d) > 0);
  const toDateMin = sum(days, upTo);
  const prevToDateMin = sum(prevDays, prevUpTo);
  const expectedMin = counted.reduce(
    (a, d) => a + (d.kind === "full" ? targetDailyMin : d.kind === "half" ? targetDailyMin / 2 : 0),
    0,
  );
  const byWeekday = [0, 0, 0, 0, 0, 0, 0];
  for (const d of counted) {
    const [y, m, dd] = d.date.split("-").map(Number);
    const wd = (new Date(y, m - 1, dd).getDay() + 6) % 7;
    byWeekday[wd] += workedMin(d);
  }
  return {
    month,
    throughDay: through,
    totalMin: sum(days, `${month}-31`),
    toDateMin,
    prevToDateMin,
    prevTotalMin: sum(prevDays, `${prev}-31`),
    deltaMin: toDateMin - prevToDateMin,
    daysWorked: worked.length,
    officeDays: worked.filter((d) => d.atOffice).length,
    avgMin: worked.length ? Math.round(toDateMin / worked.length) : 0,
    expectedMin: Math.round(expectedMin),
    vsTargetMin: Math.round(toDateMin - expectedMin),
    byWeekday,
    pay: payOf(days, upTo, targetDailyMin, cfg),
    payPrev: payOf(prevDays, prevUpTo, targetDailyMin, cfg),
    payMonth: payOf(days, `${month}-31`, targetDailyMin, cfg),
    travelToDate: counted.reduce((a, d) => a + travelOf(d), 0),
    travelPrev: prevDays.filter((d) => d.date <= prevUpTo).reduce((a, d) => a + travelOf(d), 0),
    travelMonth: days.reduce((a, d) => a + travelOf(d), 0),
    commuteToDate: counted.reduce((a, d) => a + (d.commute ?? 0), 0),
    commuteDays: counted.filter((d) => (d.commute ?? 0) > 0).length,
    visitDays: counted.filter((d) => (d.visits ?? []).length > 0).length,
    places: placeTotals(counted),
  };
}

function placeTotals(days: DayLike[]): Summary["places"] {
  const m = new Map<string, { place: string; visits: number; expense: number }>();
  for (const d of days)
    for (const v of d.visits ?? []) {
      const k = v.place.trim().toLowerCase();
      const e = m.get(k) ?? { place: v.place.trim(), visits: 0, expense: 0 };
      e.visits += 1;
      e.expense += v.expense;
      m.set(k, e);
    }
  return [...m.values()].sort((a, b) => b.visits - a.visits || a.place.localeCompare(b.place));
}
