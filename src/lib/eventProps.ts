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

const hasLink = (m: Meeting | null | undefined) => m === "teams" || m === "zoom";

export interface EventExtras {
  colorId?: string | null;
  meeting?: Meeting | null;
  meetingUrl?: string | null;
  timeUnset?: TimeUnset | null;
}

/** Private properties to write. null deletes a property on PATCH; a create writes only what is set. */
export function privateProps(i: EventExtras, patch: boolean): Record<string, string | null> | undefined {
  const p: Record<string, string | null> = {};
  if (i.colorId !== undefined) p.taskyColor = isHex(i.colorId) ? i.colorId.toLowerCase() : null;
  if (i.meeting !== undefined) {
    p.taskyMeeting = i.meeting ?? null;
    p.taskyMeetingUrl = hasLink(i.meeting) ? (safeUrl(i.meetingUrl) ?? null) : null;
  }
  if (i.timeUnset !== undefined) p.taskyTime = i.timeUnset === "all" ? "none" : i.timeUnset === "end" ? "noend" : null;
  const out = Object.fromEntries(Object.entries(p).filter(([, v]) => patch || v !== null));
  return Object.keys(out).length ? out : undefined;
}

/** A Meet link is created only when the event has none yet, so saving again never makes a second one. */
export const needsMeet = (i: { meeting?: Meeting | null; meetingUrl?: string | null }) => i.meeting === "meet" && !i.meetingUrl;

type Raw = { allDay: boolean; hangoutLink?: string; extendedProperties?: { private?: Record<string, string> } };

/** Read the properties back. Anyone who can edit the event can write them, so each value is checked. */
export function readProps(e: Raw): { colorId?: string; meeting?: Meeting; meetingUrl?: string; timeUnset?: TimeUnset } {
  const p = e.extendedProperties?.private ?? {};
  const stored = MEETINGS.find((m) => m === p.taskyMeeting);
  const meet = safeUrl(e.hangoutLink);
  const meeting = stored ?? (meet ? "meet" : undefined);
  const meetingUrl = meeting === "meet" ? meet : hasLink(meeting) ? safeUrl(p.taskyMeetingUrl) : undefined;
  const timeUnset = p.taskyTime === "none" && e.allDay ? "all" : p.taskyTime === "noend" && !e.allDay ? "end" : undefined;
  return { colorId: isHex(p.taskyColor) ? p.taskyColor.toLowerCase() : undefined, meeting, meetingUrl, timeUnset };
}
