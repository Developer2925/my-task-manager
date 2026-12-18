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
