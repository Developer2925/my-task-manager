import { isHex } from "./palette";

// Google events know their eleven colours and little else. What this app adds (custom colour, meeting kind, "time not set")
// rides in the event's private extended properties, so it syncs with the event and needs no database.
export const MEETINGS = ["meet", "teams", "zoom", "person"] as const;
export type Meeting = (typeof MEETINGS)[number];
export type TimeUnset = "all" | "end"; // all: no times at all (saved as a dated event). end: only the start is known.

/** http(s) URL only, so a stored link can never be a javascript: or data: URL. */
export function safeUrl(v: unknown): string | undefined {
  if (typeof v !== "string" || v.length > 500) return undefined;
  try {
    const u = new URL(v);
    return u.protocol === "https:" ? u.href : undefined;
  } catch {
    return undefined;
  }
}

/** Every online kind can carry a link, ID and passcode; an in-person meeting cannot. */
const hasLink = (m: Meeting | null | undefined) => !!m && m !== "person";
/** ID and passcode: trimmed, short, empty means none. */
const short = (v: unknown): string | undefined => (typeof v === "string" && v.trim() && v.trim().length <= 64 ? v.trim() : undefined);

export interface EventExtras {
  colorId?: string | null;
  meeting?: Meeting | null;
  meetingUrl?: string | null;
  meetingId?: string | null;
  meetingPass?: string | null;
  timeUnset?: TimeUnset | null;
  cancelled?: boolean | null;
  done?: boolean | null;
  hostOther?: boolean | null; // Meet only: someone else hosts, so no link is created
}

/** Private properties to write. null deletes a property on PATCH; a create writes only what is set. */
export function privateProps(i: EventExtras, patch: boolean): Record<string, string | null> | undefined {
  const p: Record<string, string | null> = {};
  if (i.colorId !== undefined) p.taskyColor = isHex(i.colorId) ? i.colorId.toLowerCase() : null;
  if (i.meeting !== undefined) {
    p.taskyMeeting = i.meeting ?? null;
    p.taskyMeetingUrl = hasLink(i.meeting) ? (safeUrl(i.meetingUrl) ?? null) : null;
    p.taskyMeetingId = hasLink(i.meeting) ? (short(i.meetingId) ?? null) : null;
    p.taskyMeetingPass = hasLink(i.meeting) ? (short(i.meetingPass) ?? null) : null;
  }
  if (i.timeUnset !== undefined) p.taskyTime = i.timeUnset === "all" ? "none" : i.timeUnset === "end" ? "noend" : null;
  if (i.meeting !== undefined || i.hostOther !== undefined) p.taskyHost = i.meeting === "meet" && i.hostOther ? "other" : null;
  if (i.cancelled !== undefined) p.taskyCancelled = i.cancelled ? "1" : null;
  if (i.done !== undefined) p.taskyDone = i.done ? "1" : null;
  const out = Object.fromEntries(Object.entries(p).filter(([, v]) => patch || v !== null));
  return Object.keys(out).length ? out : undefined;
}

/** Google can refuse to clear a private property the event never had, so a clear is kept only where the property exists. */
export function skipAbsentClears(props: Record<string, string | null> | undefined, existing: Record<string, string> | undefined): Record<string, string | null> | undefined {
  if (!props) return undefined;
  const out = Object.fromEntries(Object.entries(props).filter(([k, v]) => v !== null || (existing && k in existing)));
  return Object.keys(out).length ? out : undefined;
}

/** A Meet link is created only when the event has none yet, so saving again never makes a second one. */
export const needsMeet = (i: { meeting?: Meeting | null; meetingUrl?: string | null; hostOther?: boolean | null }) => i.meeting === "meet" && !i.meetingUrl && !i.hostOther;

type Raw = { allDay: boolean; hangoutLink?: string; extendedProperties?: { private?: Record<string, string> } };

/** Read the properties back. Anyone who can edit the event can write them, so each value is checked. */
export function readProps(e: Raw): { colorId?: string; meeting?: Meeting; meetingUrl?: string; meetingId?: string; meetingPass?: string; timeUnset?: TimeUnset; cancelled?: true; done?: true; hostOther?: true } {
  const p = e.extendedProperties?.private ?? {};
  const stored = MEETINGS.find((m) => m === p.taskyMeeting);
  const meet = safeUrl(e.hangoutLink);
  const meeting = stored ?? (meet ? "meet" : undefined);
  // Meet: a link pasted from another host wins over the one Google created.
  const pasted = hasLink(meeting) ? safeUrl(p.taskyMeetingUrl) : undefined;
  const meetingUrl = meeting === "meet" ? (pasted ?? meet) : pasted;
  const timeUnset = p.taskyTime === "none" && e.allDay ? "all" : p.taskyTime === "noend" && !e.allDay ? "end" : undefined;
  return { colorId: isHex(p.taskyColor) ? p.taskyColor.toLowerCase() : undefined, meeting, meetingUrl, meetingId: hasLink(meeting) ? short(p.taskyMeetingId) : undefined, meetingPass: hasLink(meeting) ? short(p.taskyMeetingPass) : undefined, timeUnset, cancelled: p.taskyCancelled === "1" ? true : undefined, done: p.taskyDone === "1" ? true : undefined, hostOther: meeting === "meet" && p.taskyHost === "other" ? true : undefined };
}
