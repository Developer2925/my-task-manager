import { addDays } from "./client/util";
import type { TimeUnset } from "./eventProps";

export interface TimeForm { allDay: boolean; sDate: string; eDate: string; sTime: string; eTime: string }
export interface Wire { allDay: boolean; start: string; end: string; timeUnset: TimeUnset | null }

const m = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const hm = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

/** Form -> what is sent. Start "not set" is saved as a dated event; end "not set" as one hour after the start. Both are flagged. */
export function toWire(f: TimeForm): Wire {
  const day = { allDay: true, start: f.sDate, end: addDays(f.eDate, 1) };
  if (f.allDay) return { ...day, timeUnset: null };
  if (!f.sTime) return { ...day, timeUnset: "all" };
  if (!f.eTime) return { allDay: false, start: `${f.sDate}T${f.sTime}`, end: `${f.sDate}T${hm(Math.min(m(f.sTime) + 60, 1439))}`, timeUnset: "end" };
  return { allDay: false, start: `${f.sDate}T${f.sTime}`, end: `${f.eDate}T${f.eTime}`, timeUnset: null };
}

export function fromWire(e: { allDay: boolean; start: string; end: string; timeUnset?: TimeUnset }): TimeForm {
  const sDate = e.start.slice(0, 10);
  if (e.allDay) {
    const eDate = addDays(e.end.slice(0, 10), -1);
    return e.timeUnset === "all" ? { allDay: false, sDate, eDate, sTime: "", eTime: "" } : { allDay: true, sDate, eDate, sTime: "09:00", eTime: "10:00" };
  }
  return { allDay: false, sDate, eDate: e.end.slice(0, 10), sTime: e.start.slice(11, 16), eTime: e.timeUnset === "end" ? "" : e.end.slice(11, 16) };
}

/** Times that are not set are never compared. */
export function timesError(f: TimeForm): string | null {
  if (f.eDate < f.sDate || (!f.allDay && f.sTime && f.eTime && f.eDate === f.sDate && f.eTime <= f.sTime)) return "The event must end after it starts.";
  return null;
}

/** The time of an event as one short label. */
export function timeLabel(e: { allDay: boolean; start: string; end: string; timeUnset?: TimeUnset }): string {
  if (e.allDay) return e.timeUnset === "all" ? "Time not set" : "All day";
  return e.timeUnset === "end" ? e.start.slice(11, 16) : `${e.start.slice(11, 16)}\u2013${e.end.slice(11, 16)}`;
}
