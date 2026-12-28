import { z } from "zod";

// An alert is "N minutes before the event starts", delivered in the app (and as push) or by email.
export const CHANNELS = ["app", "email"] as const;
export type Channel = (typeof CHANNELS)[number];
export const UNITS = ["minutes", "hours", "days", "weeks"] as const;
export type Unit = (typeof UNITS)[number];
export interface AlertCfg { minutes: number; channel: Channel }

const UNIT_MIN: Record<Unit, number> = { minutes: 1, hours: 60, days: 1440, weeks: 10080 };
export const PRESETS = [0, 10, 60, 1440] as const;
export const MAX_MIN = 52 * 10080; // one year ahead
export const MAX_ALERTS = 20;

export const alertsSchema = z.array(z.strictObject({ minutes: z.number().int().min(0).max(MAX_MIN), channel: z.enum(CHANNELS) })).max(MAX_ALERTS);

export const toMinutes = (n: number, unit: Unit) => n * UNIT_MIN[unit];

/** The largest unit that divides the minutes evenly, for showing a stored offset as counter + unit. */
export function splitMinutes(m: number): { n: number; unit: Unit } {
  for (const u of ["weeks", "days", "hours"] as const) if (m > 0 && m % UNIT_MIN[u] === 0) return { n: m / UNIT_MIN[u], unit: u };
  return { n: m, unit: "minutes" };
}

export function label(m: number): string {
  if (m === 0) return "At time of event";
  const { n, unit } = splitMinutes(m);
  return `${n} ${n === 1 ? unit.slice(0, -1) : unit} before`;
}

export function dedupe(list: AlertCfg[]): AlertCfg[] {
  const seen = new Set<string>();
  return list.filter((a) => {
    const k = `${a.minutes}:${a.channel}`;
    return seen.has(k) ? false : (seen.add(k), true);
  });
}

function offsetMs(utcMs: number, tz: string): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(new Date(utcMs))
      .map((x) => [x.type, x.value]),
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - utcMs;
}

/** Wall-clock "YYYY-MM-DDTHH:mm" in an IANA zone -> the UTC instant. A bad zone is read as UTC. */
export function zonedToUtc(local: string, tz: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!m) return new Date(NaN);
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  try {
    let t = guess - offsetMs(guess, tz);
    t = guess - offsetMs(t, tz);
    return new Date(t);
  } catch {
    return new Date(guess);
  }
}

const HAS_OFFSET = /(Z|[+-]\d{2}:?\d{2})$/;
/** Whether the calendar zone is needed to place this start in time. */
export const needsZone = (start: string, allDay: boolean) => allDay || !HAS_OFFSET.test(start);
/** When the event starts. A timed event carries its own offset; a date-only or offset-less start is read in the calendar's zone. An all-day event is anchored at 09:00. */
export function eventStartUtc(start: string, allDay: boolean, tz: string): Date {
  if (allDay) return zonedToUtc(`${start.slice(0, 10)}T09:00`, tz);
  return HAS_OFFSET.test(start) ? new Date(start) : zonedToUtc(start.slice(0, 16), tz);
}

export const fireAt = (start: string, allDay: boolean, tz: string, minutes: number) => new Date(eventStartUtc(start, allDay, tz).getTime() - minutes * 60_000);

const day = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
};

export function notificationText(title: string, start: string, allDay: boolean, minutes: number): { title: string; body: string } {
  return { title, body: `${label(minutes)} \u00b7 ${day(start)}${allDay ? "" : `, ${start.slice(11, 16)}`}` };
}

export interface StoredAlert extends AlertCfg { eventStart: string; allDay: boolean; eventTitle: string; sentAt?: Date | null }
export interface EventLite { title: string; start: string; allDay: boolean }
export interface AlertWrite extends AlertCfg { fireAt: Date; sentAt: Date | null; eventTitle: string; eventStart: string; allDay: boolean; purgeAt: Date }

const same = (a: AlertCfg, b: AlertCfg) => a.minutes === b.minutes && a.channel === b.channel;

/** What to remove and write so the stored alerts match the wanted ones for this event.
 *  An alert whose time has passed is stored as handled, so the choice survives a reopen but never fires. */
export function planAlerts(existing: StoredAlert[], target: AlertCfg[], ev: EventLite, tz: string, now: Date): { remove: AlertCfg[]; write: AlertWrite[] } {
  const want = dedupe(target);
  const startsAt = eventStartUtc(ev.start, ev.allDay, tz);
  const purgeAt = new Date(Math.max(startsAt.getTime(), now.getTime()) + 7 * 86_400_000);
  const remove = existing.filter((e) => !want.some((w) => same(w, e))).map(({ minutes, channel }) => ({ minutes, channel }));
  const write = want.map((w) => {
    const ex = existing.find((e) => same(e, w));
    const fire = fireAt(ev.start, ev.allDay, tz, w.minutes);
    const unmoved = !!ex && ex.eventStart === ev.start && ex.allDay === ev.allDay;
    const sentAt = unmoved ? (ex.sentAt ?? null) : fire.getTime() > now.getTime() ? null : now;
    return { ...w, fireAt: fire, sentAt, eventTitle: ev.title, eventStart: ev.start, allDay: ev.allDay, purgeAt };
  });
  return { remove, write };
}
