export const cn = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");

/** Today as YYYY-MM-DD in a time zone. */
export function todayIn(tz?: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz || undefined, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  }
}

/** Now as HH:mm in a time zone. */
export function nowHM(tz?: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: tz || undefined, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
  }
}

export const uid = () => Math.random().toString(36).slice(2, 10);

export const money = (x: number, currency: string): string => {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency, currencyDisplay: "narrowSymbol" }).format(x);
  } catch {
    return `${currency} ${x}`;
  }
};

/** The device's time zone, e.g. "Asia/Tokyo". */
export const deviceTz = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;
/** The zone to use for a user setting: their pick, or the device's when empty. */
export const zoneOf = (tz?: string | null): string => tz || deviceTz();

const p2 = (n: number) => String(n).padStart(2, "0");
// "930", "9:30", "9" -> "09:30" | "09:00"; "" stays ""; anything else is invalid (null).
export function normTime(s: string): string | null {
  const t = s.trim();
  if (!t) return "";
  const m = /^(\d{1,2})(?::?(\d{2}))?$/.exec(t);
  if (!m) return null;
  const h = Number(m[1]), mi = m[2] ? Number(m[2]) : 0;
  return h > 23 || mi > 59 ? null : `${p2(h)}:${p2(mi)}`;
}


export const addDays = (d: string, n: number): string => {
  const [y, m, dd] = d.split("-").map(Number);
  const x = new Date(y, m - 1, dd + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const daysBetween = (a: string, b: string): number => {
  const t = (s: string) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / 864e5);
};
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

// Moving the start keeps the length of the event (like Google Calendar): the end moves with it.
export const endAfterStartDate = (oldStart: string, end: string, newStart: string): string =>
  /^\d{4}-\d{2}-\d{2}$/.test(oldStart) && /^\d{4}-\d{2}-\d{2}$/.test(end) ? addDays(end, daysBetween(oldStart, newStart)) : newStart;
export const endAfterStartTime = (oldStart: string, end: string, newStart: string, sameDay: boolean): string => {
  if (!sameDay || !oldStart || !end || !newStart) return end;
  const m = mins(end) + mins(newStart) - mins(oldStart);
  return m < 0 || m > 1439 ? end : `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

export type LinkPart = { text: string; url?: string };
// Split text into plain and http(s) link parts. Only http and https are ever linked.
export function splitLinks(text: string): LinkPart[] {
  const out: LinkPart[] = [];
  let at = 0;
  for (const m of text.matchAll(/https?:\/\/[^\s<>"']+/g)) {
    let u = m[0];
    u = u.replace(/[.,;:!?]+$/, "");
    while (u.endsWith(")") && (u.match(/\)/g) ?? []).length > (u.match(/\(/g) ?? []).length) u = u.slice(0, -1);
    try { if (!/^https?:$/.test(new URL(u).protocol)) continue; } catch { continue; }
    const i = m.index ?? 0;
    if (i > at) out.push({ text: text.slice(at, i) });
    out.push({ text: u, url: u });
    at = i + u.length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}
