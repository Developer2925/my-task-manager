import { describe, expect, it } from "vitest";
import { breakStep, liveEnd, summarize, workedMin } from "./hours";
import { nextDue } from "./dates";
import { cell } from "./csv";

const d = (kind: "full" | "half" | "leave" | "holiday" | "off", start?: string, end?: string, bs?: string, be?: string) => ({
  kind, start, end, breakStart: bs, breakEnd: be,
});

describe("workedMin (HRS vectors)", () => {
  it("full day with lunch", () => expect(workedMin(d("full", "09:00", "18:00", "12:00", "13:00"))).toBe(480));
  it("half day", () => expect(workedMin(d("half", "09:00", "13:00"))).toBe(240));
  it("overnight with break", () => expect(workedMin(d("full", "22:00", "06:00", "01:00", "01:30"))).toBe(450));
  it("leave is 0", () => expect(workedMin(d("leave", "09:00", "18:00"))).toBe(0));
  it("holiday and off are 0", () => {
    expect(workedMin(d("holiday", "09:00", "18:00"))).toBe(0);
    expect(workedMin(d("off", "09:00", "18:00"))).toBe(0);
  });
  it("missing end is 0", () => expect(workedMin(d("full", "09:00"))).toBe(0));
  it("break larger than shift never goes negative", () =>
    expect(workedMin(d("full", "09:00", "10:00", "09:00", "11:00"))).toBe(0));
});

describe("summarize", () => {
  const day = (date: string) => ({ date, ...d("full", "09:00", "17:00") });
  it("same-point comparison clamps to last month length", () => {
    const days = [day("2026-03-30"), day("2026-03-31")];
    const prevDays = [day("2026-02-27"), day("2026-02-28")];
    const s = summarize({ month: "2026-03", days, prevDays, today: "2026-03-31", targetDailyMin: 480 });
    expect(s.toDateMin).toBe(960);
    expect(s.prevToDateMin).toBe(960); // Feb has 28 days, so through Feb 28
    expect(s.deltaMin).toBe(0);
  });
  it("future month counts nothing", () => {
    const s = summarize({ month: "2027-01", days: [day("2027-01-05")], prevDays: [], today: "2026-12-18", targetDailyMin: 480 });
    expect(s.throughDay).toBe(0);
    expect(s.toDateMin).toBe(0);
  });
});

describe("nextDue", () => {
  it("weekdays skips the weekend", () => expect(nextDue("2026-12-18", "weekdays")).toBe("2026-12-21"));
  it("monthly clamps", () => expect(nextDue("2026-01-31", "monthly")).toBe("2026-02-28"));
  it("none", () => expect(nextDue("2026-12-18", "none")).toBeNull());
});

describe("csv cell", () => {
  it("neutralises formulas", () => expect(cell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)"));
  it("quotes commas and quotes", () => expect(cell('a,"b"')).toBe('"a,""b"""'));
});

import { breakdown, NO_PAY, payOf, roundMoney, type PayCfg } from "./hours";

const cfg: PayCfg = { ...NO_PAY, fixedSalary: 206000, fixedOvertime: 28000, fixedOvertimeHours: 20, overtime: 1500, night: 1900, nightStart: "22:30", nightEnd: "05:00", unpaidDeduction: 1000 };
const day = (date: string, x: Omit<import("./hours").DayLike, "date">) => ({ date, ...x });
const END = "2026-12-31";

describe("breakdown", () => {
  it("overtime ends the shift, no night", () => {
    const b = breakdown(d("full", "09:00", "20:00", "12:00", "13:00"), 480, cfg);
    expect([b.regularMin, b.overtimeMin, b.nightMin]).toEqual([480, 120, 0]);
  });
  it("overtime after the night start is late-night overtime", () => {
    const b = breakdown(d("full", "09:00", "23:30", "12:00", "13:00"), 480, cfg);
    expect([b.regularMin, b.overtimeMin, b.nightMin]).toEqual([480, 270, 60]);
  });
  it("night work inside the regular hours is not late-night overtime", () => {
    const b = breakdown(d("full", "15:00", "23:00"), 480, cfg);
    expect([b.regularMin, b.overtimeMin, b.nightMin]).toEqual([480, 0, 0]);
  });
  it("overnight overtime past midnight stays in the night window", () => {
    // 14:00-02:00, break 18:00-18:30: worked 690, overtime = last 210 min = 22:30-02:00, all night
    const b = breakdown(d("full", "14:00", "02:00", "18:00", "18:30"), 480, cfg);
    expect([b.regularMin, b.overtimeMin, b.nightMin]).toEqual([480, 0, 210]);
  });
  it("night start is the user's to set (default 22:00)", () => {
    const x = d("full", "09:00", "23:30", "12:00", "13:00");
    expect(breakdown(x, 480, { ...cfg, nightStart: "23:00" }).nightMin).toBe(30);
    expect(breakdown(x, 480, NO_PAY).nightMin).toBe(90);
  });
  it("full official leave = 8 h paid, auto", () => {
    expect(breakdown({ kind: "leave", leaveType: "official" }, 480).paidLeaveMin).toBe(480);
    expect(breakdown({ kind: "leave" }, 480).paidLeaveMin).toBe(480); // default official
  });
  it("unofficial leave is unpaid", () => {
    const u = breakdown({ kind: "leave", leaveType: "unofficial" }, 480);
    expect([u.paidLeaveMin, u.unpaidLeaveMin]).toEqual([0, 480]);
  });
  it("half day worked + half day official leave = worked half + 4 h leave", () => {
    const b = breakdown({ ...d("half", "09:00", "13:00"), leaveType: "official" }, 480, cfg);
    expect([b.workedMin, b.regularMin, b.paidLeaveMin]).toEqual([240, 240, 240]);
  });
});

describe("pay", () => {
  const ot = (date: string, mins: number) => day(date, d("full", "09:00", `${String(Math.floor((540 + 480 + mins) / 60)).padStart(2, "0")}:${String((540 + 480 + mins) % 60).padStart(2, "0")}`));
  it("fixed pay is received with zero overtime", () => {
    const t = payOf([day("2026-12-17", d("full", "09:00", "17:00"))], END, 480, cfg);
    expect(t.total).toBe(206000 + 28000);
    expect(t.fixedLeftMin).toBe(1200);
  });
  it("fixed allowance is added to the total and shown on its own", () => {
    const t = payOf([day("2026-12-17", d("full", "09:00", "17:00"))], END, 480, { ...cfg, fixedAllowance: 15000 });
    expect([t.fixedAllowance, t.total]).toEqual([15000, 206000 + 15000 + 28000]);
    expect(payOf([], END, 480, NO_PAY).fixedAllowance).toBe(0);
  });
  it("overtime inside the fixed 20 h adds nothing", () => {
    const t = payOf([ot("2026-12-01", 600)], END, 480, cfg); // 10 h overtime
    expect([t.fixedUsedMin, t.extraOvertimeMin, t.total]).toEqual([600, 0, 234000]);
  });
  it("25 minutes beyond the block pays exactly 25 minutes", () => {
    const t = payOf([ot("2026-12-01", 1200), ot("2026-12-02", 25)], END, 480, cfg);
    expect(t.extraOvertimeMin).toBe(25);
    expect(t.total).toBeCloseTo(234000 + (25 * 1500) / 60, 6);
  });
  it("the block fills across days in date order", () => {
    const t = payOf([ot("2026-12-02", 60), ot("2026-12-01", 1170)], END, 480, cfg);
    expect(t.extraOvertimeMin).toBe(30);
  });
  it("late-night overtime beyond the block uses the night wage", () => {
    const x = day("2026-12-01", d("full", "09:00", "23:00", "12:00", "13:00")); // overtime 18:00-23:00: 270 normal + 30 night? night starts 22:30
    const t = payOf([x], END, 480, { ...cfg, fixedOvertimeHours: 0 });
    expect([t.extraOvertimeMin, t.extraNightMin]).toEqual([270, 30]);
    expect(t.variable).toBeCloseTo((270 * 1500) / 60 + (30 * 1900) / 60, 6);
  });
  it("late-night can stay outside the fixed block", () => {
    const x = day("2026-12-01", d("full", "09:00", "23:00", "12:00", "13:00"));
    const t = payOf([x], END, 480, { ...cfg, fixedCoversNight: false });
    expect([t.extraOvertimeMin, t.extraNightMin, t.fixedUsedMin]).toEqual([0, 30, 270]);
  });
  it("unofficial leave deducts per hour, official does not", () => {
    const t = payOf([day("2026-12-01", { kind: "leave", leaveType: "unofficial" }), day("2026-12-02", { kind: "leave", leaveType: "official" })], END, 480, cfg);
    expect(t.deduction).toBe(8000);
    expect(t.total).toBe(234000 - 8000);
  });
  it("unset amounts give 0", () => {
    expect(payOf([day("2026-12-01", d("full", "09:00", "18:00"))], END, 480, NO_PAY).total).toBe(0);
  });
  it("roundMoney follows currency digits", () => {
    expect(roundMoney(1234.567, "JPY")).toBe(1235);
    expect(roundMoney(1234.567, "USD")).toBe(1234.57);
  });
});

import { travelOf } from "./hours";

describe("travel", () => {
  const v = (place: string, expense: number) => ({ place, expense });
  it("sums every visit of a day", () => expect(travelOf({ visits: [v("Head office", 640), v("Clinic B", 380), v("Lab", 500)] })).toBe(1520));
  it("no visits is 0", () => expect(travelOf({})).toBe(0));
  it("summary totals travel and counts places", () => {
    const days = [
      { date: "2026-12-10", ...d("full", "09:00", "18:00"), visits: [v("Head office", 640), v("Clinic B", 380)] },
      { date: "2026-12-11", ...d("full", "09:00", "18:00"), visits: [v("head office", 640)] },
      { date: "2026-12-12", ...d("full", "09:00", "18:00") },
    ];
    const s = summarize({ month: "2026-12", days, prevDays: [{ date: "2026-11-05", ...d("full", "09:00", "18:00"), visits: [v("Lab", 500)] }], today: "2026-12-18", targetDailyMin: 480 });
    expect([s.travelToDate, s.travelPrev, s.visitDays]).toEqual([1660, 500, 2]);
    expect(s.places[0]).toEqual({ place: "Head office", visits: 2, expense: 1280 });
  });
});

describe("commute", () => {
  const v = (place: string, expense: number) => ({ place, expense });
  it("adds the commute to the visits of a day", () => expect(travelOf({ commute: 420, visits: [v("Clinic B", 380)] })).toBe(800));
  it("commute alone is the day's travel", () => expect(travelOf({ commute: 420 })).toBe(420));
  it("summary splits commute from place visits and counts commute days", () => {
    const days = [
      { date: "2026-12-10", ...d("full", "09:00", "18:00"), atOffice: true, commute: 420, visits: [v("Clinic B", 380)] },
      { date: "2026-12-11", ...d("full", "09:00", "18:00"), atOffice: true, commute: 420 },
      { date: "2026-12-12", ...d("full", "09:00", "18:00"), commute: 0 },
    ];
    const s = summarize({ month: "2026-12", days, prevDays: [{ date: "2026-11-05", ...d("full", "09:00", "18:00"), commute: 420 }], today: "2026-12-18", targetDailyMin: 480 });
    expect([s.commuteToDate, s.commuteDays, s.travelToDate, s.travelPrev, s.travelMonth]).toEqual([840, 2, 1220, 420, 1220]);
    expect(s.places).toEqual([{ place: "Clinic B", visits: 1, expense: 380 }]);
  });
});

describe("live day and break buttons", () => {
  it("open day counts up to now", () => expect(workedMin(liveEnd(d("full", "09:00"), "11:00"))).toBe(120));
  it("a running break is not counted as work", () => expect(workedMin(liveEnd(d("full", "09:00", undefined, "10:00"), "11:30"))).toBe(60));
  it("finished day is left alone", () => {
    const x = d("full", "09:00", "17:00", "12:00");
    expect(liveEnd(x, "20:00")).toBe(x);
  });
  it("start break", () => expect(breakStep({ start: "09:00", end: null, breakStart: null, breakEnd: null }, "12:00")).toEqual({ breakStart: "12:00", breakEnd: null, msg: "Break started at 12:00" }));
  it("end break", () => expect(breakStep({ start: "09:00", end: null, breakStart: "12:00", breakEnd: null }, "12:45")).toEqual({ breakStart: "12:00", breakEnd: "12:45", msg: "Break ended at 12:45" }));
  it("ending in the same minute cancels the break", () => expect(breakStep({ start: "09:00", end: null, breakStart: "12:00", breakEnd: null }, "12:00")).toEqual({ breakStart: null, breakEnd: null, msg: "Break cancelled" }));
  it("no button before clock in, after clock out or once a break is done", () => {
    expect(breakStep({ start: null, end: null, breakStart: null, breakEnd: null }, "12:00")).toBeNull();
    expect(breakStep({ start: "09:00", end: "18:00", breakStart: null, breakEnd: null }, "19:00")).toBeNull();
    expect(breakStep({ start: "09:00", end: null, breakStart: "12:00", breakEnd: "13:00" }, "14:00")).toBeNull();
  });
});
