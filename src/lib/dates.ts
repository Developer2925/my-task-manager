import { addDays, addMonths, format } from "date-fns";

// Dates are "YYYY-MM-DD" and times "HH:mm" strings. Never new Date("YYYY-MM-DD") (parses as UTC).
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const MONTH_RE = /^\d{4}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const toMin = (t: string): number => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

/** 125 -> "2:05" */
export const fmtHM = (min: number): string => {
  const sign = min < 0 ? "-" : "";
  const a = Math.abs(Math.round(min));
  return `${sign}${Math.floor(a / 60)}:${String(a % 60).padStart(2, "0")}`;
};

export const parseYmd = (s: string): Date => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const ymd = (d: Date): string => format(d, "yyyy-MM-dd");
export const monthOf = (s: string): string => s.slice(0, 7);

export const daysInMonth = (ym: string): number => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m, 0).getDate();
};

export const shiftMonth = (ym: string, n: number): string => format(addMonths(parseYmd(`${ym}-01`), n), "yyyy-MM");

/** Next due date of a repeating task. "none" returns null. */
export function nextDue(due: string, repeat: "none" | "daily" | "weekdays" | "weekly" | "monthly"): string | null {
  const d = parseYmd(due);
  switch (repeat) {
    case "daily":
      return ymd(addDays(d, 1));
    case "weekly":
      return ymd(addDays(d, 7));
    case "monthly":
      return ymd(addMonths(d, 1));
    case "weekdays": {
      let n = addDays(d, 1);
      while (n.getDay() === 0 || n.getDay() === 6) n = addDays(n, 1);
      return ymd(n);
    }
    default:
      return null;
  }
}
