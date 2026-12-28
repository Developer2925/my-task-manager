import { env } from "./env";
import { open, seal } from "./crypto";
import { Account, type IAccount } from "./models";
import { HttpError } from "./guard";
import { randomUUID } from "node:crypto";
import type { AlertCfg } from "./alerts";
import { needsMeet, privateProps, readProps, skipAbsentClears, type EventExtras, type Meeting, type TimeUnset } from "./eventProps";
import type { HydratedDocument, Types } from "mongoose";

const AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const CAL = "https://www.googleapis.com/calendar/v3";
const SCOPES = ["openid", "email", "profile", "https://www.googleapis.com/auth/calendar.events", "https://www.googleapis.com/auth/calendar.calendarlist.readonly"];

export const redirectUri = () => `${env.appUrl}/api/auth/google/callback`;

export function authUrl(state: string, hint?: string): string {
  const p = new URLSearchParams({
    client_id: env.googleId,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  if (hint) p.set("login_hint", hint);
  return `${AUTH}?${p}`;
}

type TokenRes = { access_token: string; expires_in: number; refresh_token?: string; error?: string };

async function tokenCall(params: Record<string, string>): Promise<TokenRes> {
  const r = await fetch(TOKEN, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.googleId, client_secret: env.googleSecret, ...params }),
    cache: "no-store",
  });
  const j = (await r.json()) as TokenRes;
  if (!r.ok) throw Object.assign(new Error(j.error ?? "token error"), { grant: j.error });
  return j;
}

export const exchangeCode = (code: string) => tokenCall({ code, grant_type: "authorization_code", redirect_uri: redirectUri() });

export async function userinfo(accessToken: string): Promise<{ sub: string; email: string; name?: string; picture?: string }> {
  const r = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${accessToken}` }, cache: "no-store" });
  if (!r.ok) throw new HttpError(502, "Google userinfo failed");
  return r.json();
}

type AccDoc = HydratedDocument<IAccount>;

/** Valid access token for an account. Refreshes and caches; flags needsReauth when Google revokes. */
export async function accessTokenFor(a: AccDoc): Promise<string> {
  if (a.isDev) throw new HttpError(409, "Dev account has no Google calendar");
  if (a.needsReauth) throw new HttpError(409, "Reconnect this account");
  if (a.accessTokenEnc && a.accessExpiresAt && a.accessExpiresAt.getTime() - Date.now() > 60_000) return open(a.accessTokenEnc);
  try {
    const t = await tokenCall({ grant_type: "refresh_token", refresh_token: open(a.refreshTokenEnc) });
    a.accessTokenEnc = seal(t.access_token);
    a.accessExpiresAt = new Date(Date.now() + t.expires_in * 1000);
    await a.save();
    return t.access_token;
  } catch (e) {
    if ((e as { grant?: string }).grant === "invalid_grant") {
      a.needsReauth = true;
      await a.save();
      throw new HttpError(409, "Reconnect this account");
    }
    throw new HttpError(502, "Google token refresh failed");
  }
}

async function g<T>(a: AccDoc, path: string, init: RequestInit = {}): Promise<T> {
  const token = await accessTokenFor(a);
  const r = await fetch(`${CAL}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...init.headers },
    cache: "no-store",
  });
  if (r.status === 204) return undefined as T;
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401) {
      a.accessExpiresAt = undefined;
      await a.save();
    }
    throw new HttpError(r.status === 404 ? 404 : 502, (j as { error?: { message?: string } }).error?.message ?? "Google Calendar error");
  }
  return j as T;
}

export async function listCalendars(a: AccDoc) {
  const j = await g<{ items: { id: string; summary: string; backgroundColor?: string; accessRole: string; primary?: boolean }[] }>(a, "/users/me/calendarList?minAccessRole=reader&maxResults=250");
  return j.items.map((c) => ({ calId: c.id, summary: c.summary, color: c.backgroundColor, accessRole: c.accessRole, primary: !!c.primary }));
}

/** Refresh the calendar list but keep the user's selection. */
export async function syncCalendars(a: AccDoc): Promise<void> {
  const fresh = await listCalendars(a);
  const had = new Map(a.calendars.map((c) => [c.calId, c.selected]));
  a.calendars = fresh.map((c) => ({ ...c, selected: had.get(c.calId) ?? (c.primary || c.accessRole === "owner") }));
  await a.save();
}

export interface AppEvent {
  id: string;
  accountId: string;
  calendarId: string;
  title: string;
  description: string;
  location: string;
  allDay: boolean;
  start: string;
  end: string;
  link?: string;
  colorId?: string;
  meeting?: Meeting;
  meetingUrl?: string; // Meet: the Google link. Teams and Zoom: the link the user pasted.
  meetingId?: string; // Teams and Zoom only
  meetingPass?: string;
  timeUnset?: TimeUnset;
  cancelled?: boolean;
  done?: boolean;
  alerts?: AlertCfg[];
  hostOther?: boolean;
}
type GEvent = { id: string; summary?: string; description?: string; location?: string; start: { date?: string; dateTime?: string }; end: { date?: string; dateTime?: string }; htmlLink?: string; hangoutLink?: string; status?: string; extendedProperties?: { private?: Record<string, string> }; colorId?: string };

const extras = (e: GEvent) => {
  const x = readProps({ ...e, allDay: !!e.start.date });
  return { ...x, colorId: x.colorId ?? e.colorId };
};

const norm = (a: AccDoc, calId: string, e: GEvent): AppEvent => ({
  id: e.id,
  accountId: String(a._id),
  calendarId: calId,
  title: e.summary ?? "(no title)",
  description: e.description ?? "",
  location: e.location ?? "",
  allDay: !!e.start.date,
  start: e.start.date ?? e.start.dateTime ?? "",
  end: e.end.date ?? e.end.dateTime ?? "",
  link: e.htmlLink,
  ...extras(e),
});

export interface EventInput extends EventExtras {
  title?: string;
  description?: string;
  location?: string;
  allDay?: boolean;
  start?: string;
  end?: string;
  timeZone?: string;
  remindMin?: number | null;
}

export function toGoogle(i: EventInput, patch = false, existing?: Record<string, string>) {
  const o: Record<string, unknown> = {};
  if (i.title !== undefined) o.summary = i.title;
  if (i.description !== undefined) o.description = i.description;
  if (i.location !== undefined) o.location = i.location;
  // Google only knows its eleven colours, so a custom hex is stored as a private property and the Google colour is cleared.
  if (i.colorId !== undefined) o.colorId = i.colorId && /^\d+$/.test(i.colorId) ? i.colorId : null;
  const priv = patch ? skipAbsentClears(privateProps(i, true), existing) : privateProps(i, false);
  if (priv) o.extendedProperties = { private: priv };
  if (needsMeet(i)) o.conferenceData = { createRequest: { requestId: randomUUID(), conferenceSolutionKey: { type: "hangoutsMeet" } } };
  // The calendar's default reminders would fire on top of this app's alerts, so turn them off on create and on every save.
  // Patch merges objects, so overrides someone set in Google stay.
  if (i.remindMin != null) o.reminders = { useDefault: false, overrides: [{ method: "popup", minutes: i.remindMin }] };
  else o.reminders = { useDefault: false };
  if (i.start !== undefined && i.end !== undefined && i.allDay !== undefined) {
    const pt = (v: string) => (i.allDay ? { date: v.slice(0, 10) } : { dateTime: v.length === 16 ? `${v}:00` : v, ...(i.timeZone ? { timeZone: i.timeZone } : {}) });
    o.start = pt(i.start);
    o.end = pt(i.end);
  }
  return o;
}

const enc = encodeURIComponent;
const MEET_QS = "?conferenceDataVersion=1"; // without it Google ignores conferenceData

export async function listEvents(a: AccDoc, calId: string, from: string, to: string): Promise<AppEvent[]> {
  const q = new URLSearchParams({ singleEvents: "true", orderBy: "startTime", maxResults: "250", timeMin: `${from}T00:00:00Z`, timeMax: `${to}T23:59:59Z` });
  const j = await g<{ items: GEvent[] }>(a, `/calendars/${enc(calId)}/events?${q}`);
  return j.items.filter((e) => e.status !== "cancelled").map((e) => norm(a, calId, e));
}
// Events are listed and shown as wall-clock time in the calendar's own zone, so a timed write must be read in that zone too.
// Using the user's setting here would shift the event (and can move it to another day) when it comes back.
async function inCalendarZone(a: AccDoc, calId: string, i: EventInput): Promise<EventInput> {
  if (i.allDay !== false || !i.start) return i;
  const c = await g<{ timeZone?: string }>(a, `/calendars/${enc(calId)}`).catch(() => null);
  return c?.timeZone ? { ...i, timeZone: c.timeZone } : i;
}
/** The calendar's own time zone, for placing all-day and offset-less starts in time. */
export async function calendarZone(a: AccDoc, calId: string): Promise<string> {
  const c = await g<{ timeZone?: string }>(a, `/calendars/${enc(calId)}`).catch(() => null);
  return c?.timeZone ?? "UTC";
}
export const insertEvent = async (a: AccDoc, calId: string, i: EventInput) =>
  norm(a, calId, await g<GEvent>(a, `/calendars/${enc(calId)}/events${MEET_QS}`, { method: "POST", body: JSON.stringify(toGoogle(await inCalendarZone(a, calId, i))) }));
export async function patchEvent(a: AccDoc, calId: string, id: string, i: EventInput) {
  // Read the event first: only properties it really has are cleared.
  const cur = await g<GEvent>(a, `/calendars/${enc(calId)}/events/${enc(id)}`);
  const body = toGoogle(await inCalendarZone(a, calId, i), true, cur.extendedProperties?.private);
  return norm(a, calId, await g<GEvent>(a, `/calendars/${enc(calId)}/events/${enc(id)}${MEET_QS}`, { method: "PATCH", body: JSON.stringify(body) }));
}
export const deleteEvent = (a: AccDoc, calId: string, id: string) => g<void>(a, `/calendars/${enc(calId)}/events/${enc(id)}`, { method: "DELETE" });

export async function findAccount(userId: Types.ObjectId, id: string): Promise<AccDoc> {
  const a = await Account.findOne({ _id: id, userId });
  if (!a) throw new HttpError(404, "Account not found");
  return a;
}
