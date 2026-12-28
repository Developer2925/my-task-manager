import { describe, expect, it } from "vitest";
import { privateProps, readProps, safeUrl, needsMeet, skipAbsentClears } from "./eventProps";
import { fromWire, timesError, toWire } from "./eventTime";
import { eventBody } from "./schemas";

const ev = { accountId: "a".repeat(24), calendarId: "primary", title: "Clinic", allDay: false, start: "2026-12-18T09:00", end: "2026-12-18T10:00" };
const f = (o: Partial<Parameters<typeof toWire>[0]> = {}) => ({ allDay: false, sDate: "2026-12-18", eDate: "2026-12-18", sTime: "09:00", eTime: "10:00", ...o });

describe("event time: not set", () => {
  it("both times set is a normal timed event", () => expect(toWire(f())).toEqual({ allDay: false, start: "2026-12-18T09:00", end: "2026-12-18T10:00", timeUnset: null }));
  it("start not set -> dated event, flagged", () => expect(toWire(f({ sTime: "", eTime: "" }))).toEqual({ allDay: true, start: "2026-12-18", end: "2026-12-19", timeUnset: "all" }));
  it("start not set ignores a typed end time", () => expect(toWire(f({ sTime: "" })).timeUnset).toBe("all"));
  it("end not set -> one hour after the start, flagged", () => expect(toWire(f({ eTime: "" }))).toEqual({ allDay: false, start: "2026-12-18T09:00", end: "2026-12-18T10:00", timeUnset: "end" }));
  it("end not set late in the day stays on the same day", () => expect(toWire(f({ sTime: "23:30", eTime: "", eDate: "2026-12-19" })).end).toBe("2026-12-18T23:59"));
  it("all day wins and is not flagged", () => expect(toWire(f({ allDay: true, sTime: "", eTime: "" })).timeUnset).toBeNull());
  it("multi-day all-day range ends the day after", () => expect(toWire(f({ allDay: true, eDate: "2026-12-20" })).end).toBe("2026-12-21"));
  it("reads an event back into the form", () => {
    expect(fromWire({ allDay: true, start: "2026-12-18", end: "2026-12-19", timeUnset: "all" })).toEqual(f({ sTime: "", eTime: "" }));
    expect(fromWire({ allDay: false, start: "2026-12-18T09:00", end: "2026-12-18T10:00", timeUnset: "end" })).toEqual(f({ eTime: "" }));
    expect(fromWire({ allDay: false, start: "2026-12-18T09:00", end: "2026-12-18T10:00" })).toEqual(f());
    expect(fromWire({ allDay: true, start: "2026-12-18", end: "2026-12-20" })).toEqual(f({ allDay: true, eDate: "2026-12-19", sTime: "09:00", eTime: "10:00" }));
  });
  it("validation only compares times that are set", () => {
    expect(timesError(f({ eTime: "08:00" }))).toMatch(/end after/);
    expect(timesError(f({ eTime: "" }))).toBeNull();
    expect(timesError(f({ sTime: "" }))).toBeNull();
    expect(timesError(f({ eDate: "2026-12-17" }))).toMatch(/end after/);
  });
});

describe("meeting properties", () => {
  it("ID and passcode are short strings", () => {
    expect(eventBody.safeParse({ ...ev, meeting: "zoom", meetingId: "123 456 7890", meetingPass: "x9Yz" }).success).toBe(true);
    expect(eventBody.safeParse({ ...ev, meeting: "zoom", meetingId: null, meetingPass: null }).success).toBe(true);
    expect(eventBody.safeParse({ ...ev, meeting: "zoom", meetingId: "1".repeat(65) }).success).toBe(false);
    expect(eventBody.safeParse({ ...ev, meeting: "zoom", meetingPass: 5 }).success).toBe(false);
  });
  it("ID and passcode go with online meetings, not in-person", () => {
    expect(privateProps({ meeting: "zoom", meetingId: " 123 456 ", meetingPass: "abc" }, false)).toEqual({ taskyMeeting: "zoom", taskyMeetingId: "123 456", taskyMeetingPass: "abc" });
    expect(privateProps({ meeting: "zoom", meetingId: "", meetingPass: "  " }, false)).toEqual({ taskyMeeting: "zoom" });
    for (const m of ["person", null] as const) expect(privateProps({ meeting: m, meetingId: "1", meetingPass: "2" }, true)).toMatchObject({ taskyMeetingId: null, taskyMeetingPass: null });
  });
  it("ID and passcode are read back for online meetings only, and bounded", () => {
    const r = (m: string, id?: string, pw?: string) => readProps({ allDay: false, extendedProperties: { private: { taskyMeeting: m, ...(id ? { taskyMeetingId: id } : {}), ...(pw ? { taskyMeetingPass: pw } : {}) } } });
    expect(r("teams", "123", "abc")).toMatchObject({ meetingId: "123", meetingPass: "abc" });
    expect(r("person", "123", "abc").meetingId).toBeUndefined();
    expect(r("zoom", "1".repeat(65)).meetingId).toBeUndefined();
  });
  it("only the four kinds are accepted by the API", () => {
    for (const m of ["meet", "teams", "zoom", "person", null]) expect(eventBody.safeParse({ ...ev, meeting: m }).success).toBe(true);
    for (const m of ["skype", "", 1]) expect(eventBody.safeParse({ ...ev, meeting: m }).success).toBe(false);
  });
  it("meeting links must be http(s) URLs", () => {
    expect(eventBody.safeParse({ ...ev, meeting: "zoom", meetingUrl: "https://zoom.us/j/123" }).success).toBe(true);
    for (const u of ["javascript:alert(1)", "zoom.us/j/1", "data:text/html,x", "https://" + "a".repeat(600)]) expect(eventBody.safeParse({ ...ev, meeting: "zoom", meetingUrl: u }).success).toBe(false);
    expect(eventBody.safeParse({ ...ev, timeUnset: "all" }).success).toBe(true);
    expect(eventBody.safeParse({ ...ev, timeUnset: "x" }).success).toBe(false);
  });
  it("safeUrl", () => {
    expect(safeUrl("https://teams.microsoft.com/l/meetup-join/x")).toBe("https://teams.microsoft.com/l/meetup-join/x");
    for (const v of ["javascript:alert(1)", "http://x.test", "nope", 5, undefined]) expect(safeUrl(v)).toBeUndefined();
  });
  it("create writes only what is set; patch clears what is not", () => {
    expect(privateProps({ meeting: "teams", meetingUrl: "https://teams.microsoft.com/x" }, false)).toEqual({ taskyMeeting: "teams", taskyMeetingUrl: "https://teams.microsoft.com/x" });
    expect(privateProps({ meeting: null, timeUnset: null, colorId: null }, false)).toBeUndefined();
    expect(privateProps({ meeting: null, timeUnset: null, colorId: "3" }, true)).toEqual({ taskyMeeting: null, taskyMeetingUrl: null, taskyMeetingId: null, taskyMeetingPass: null, taskyHost: null, taskyTime: null, taskyColor: null });
    expect(privateProps({}, true)).toBeUndefined();
  });
  it("a link goes with online meetings, not in-person", () => {
    expect(privateProps({ meeting: "person", meetingUrl: "https://x.test/a" }, true)?.taskyMeetingUrl).toBeNull();
    // Meet takes a pasted link too (a call run by someone else); only an in-person meeting has none
    expect(privateProps({ meeting: "meet", meetingUrl: "https://meet.google.com/a", meetingId: "abc-defg-hij" }, true)).toMatchObject({ taskyMeetingUrl: "https://meet.google.com/a", taskyMeetingId: "abc-defg-hij" });
    expect(privateProps({ meeting: "person", meetingId: "1", meetingPass: "2" }, true)).toMatchObject({ taskyMeetingId: null, taskyMeetingPass: null });
  });
  it("time flags are stored under short names", () => {
    expect(privateProps({ timeUnset: "all" }, false)).toEqual({ taskyTime: "none" });
    expect(privateProps({ timeUnset: "end" }, false)).toEqual({ taskyTime: "noend" });
  });
  it("location and description may be empty or missing", () => {
    expect(eventBody.safeParse({ ...ev, location: "", description: "" }).success).toBe(true);
    const { location, description, ...bare } = { ...ev, location: "x", description: "y" };
    void location; void description;
    expect(eventBody.safeParse(bare).success).toBe(true);
  });
  it("schema takes a boolean hostOther only", () => {
    expect(eventBody.safeParse({ ...ev, hostOther: true }).success).toBe(true);
    expect(eventBody.safeParse({ ...ev, hostOther: "other" }).success).toBe(false);
  });
  it("schema takes a boolean cancelled only", () => {
    expect(eventBody.safeParse({ ...ev, cancelled: true }).success).toBe(true);
    expect(eventBody.safeParse({ ...ev, cancelled: "1" }).success).toBe(false);
  });
  it("cancelled is stored as a flag and cleared with null", () => {
    expect(privateProps({ cancelled: true }, false)).toEqual({ taskyCancelled: "1" });
    expect(privateProps({ cancelled: false }, false)).toBeUndefined();
    expect(privateProps({ cancelled: false }, true)).toEqual({ taskyCancelled: null });
    expect(privateProps({}, true)).toBeUndefined();
  });
  it("done is stored as a flag and cleared with null", () => {
    expect(privateProps({ done: true }, false)).toEqual({ taskyDone: "1" });
    expect(privateProps({ done: false }, false)).toBeUndefined();
    expect(privateProps({ done: false }, true)).toEqual({ taskyDone: null });
  });
  it("done is read back only for the exact flag", () => {
    const d = (v: string) => readProps({ allDay: false, extendedProperties: { private: { taskyDone: v } } }).done;
    expect(d("1")).toBe(true);
    expect(d("true")).toBeUndefined();
    expect(readProps({ allDay: false }).done).toBeUndefined();
  });
  it("schema takes a boolean done only", () => {
    expect(eventBody.safeParse({ ...ev, done: true }).success).toBe(true);
    expect(eventBody.safeParse({ ...ev, done: "1" }).success).toBe(false);
  });
  it("cancelled is read back only for the exact flag", () => {
    const c = (v: string) => readProps({ allDay: false, extendedProperties: { private: { taskyCancelled: v } } }).cancelled;
    expect(c("1")).toBe(true);
    expect(c("yes")).toBeUndefined();
    expect(readProps({ allDay: false }).cancelled).toBeUndefined();
  });
  it("a clear is sent only for a property the event already has", () => {
    const props = { taskyMeeting: "person", taskyMeetingUrl: null, taskyHost: null, taskyColor: null };
    expect(skipAbsentClears(props, { taskyHost: "other" })).toEqual({ taskyMeeting: "person", taskyHost: null });
    expect(skipAbsentClears(props, undefined)).toEqual({ taskyMeeting: "person" });
    expect(skipAbsentClears({ taskyMeetingUrl: null }, {})).toBeUndefined();
    expect(skipAbsentClears(undefined, { a: "1" })).toBeUndefined();
  });
  it("host is stored for Meet only and cleared with null", () => {
    expect(privateProps({ meeting: "meet", hostOther: true }, false)).toMatchObject({ taskyHost: "other" });
    expect(privateProps({ meeting: "meet", hostOther: false }, true)).toMatchObject({ taskyHost: null });
    expect(privateProps({ meeting: "zoom", hostOther: true }, true)).toMatchObject({ taskyHost: null });
    const h = (m: string, v: string) => readProps({ allDay: false, extendedProperties: { private: { taskyMeeting: m, taskyHost: v } } }).hostOther;
    expect(h("meet", "other")).toBe(true);
    expect(h("meet", "x")).toBeUndefined();
    expect(h("zoom", "other")).toBeUndefined();
  });
  it("Meet link is requested only when the event has none", () => {
    expect(needsMeet({ meeting: "meet" })).toBe(true);
    expect(needsMeet({ meeting: "meet", meetingUrl: "https://meet.google.com/abc" })).toBe(false);
    expect(needsMeet({ meeting: "zoom" })).toBe(false);
    // someone else hosts: their link is typed in, nothing is created
    expect(needsMeet({ meeting: "meet", hostOther: true })).toBe(false);
    expect(needsMeet({ meeting: "meet", hostOther: false })).toBe(true);
    expect(needsMeet({})).toBe(false);
  });
  it("reads properties back and distrusts them", () => {
    const p = (private_: Record<string, string>, extra = {}) => readProps({ allDay: false, extendedProperties: { private: private_ }, ...extra });
    expect(p({ taskyMeeting: "zoom", taskyMeetingUrl: "https://zoom.us/j/1" })).toMatchObject({ meeting: "zoom", meetingUrl: "https://zoom.us/j/1" });
    // a pasted Meet link wins over the one Google created; a bad one is dropped
    expect(p({ taskyMeeting: "meet", taskyMeetingUrl: "https://meet.google.com/zzz-yyyy-xxx" }, { hangoutLink: "https://meet.google.com/abc-defg" }).meetingUrl).toBe("https://meet.google.com/zzz-yyyy-xxx");
    expect(p({ taskyMeeting: "meet", taskyMeetingUrl: "javascript:x" }, { hangoutLink: "https://meet.google.com/abc-defg" }).meetingUrl).toBe("https://meet.google.com/abc-defg");
    expect(p({ taskyMeeting: "meet", taskyMeetingId: "abc-defg-hij" }).meetingId).toBe("abc-defg-hij");
    expect(p({ taskyMeeting: "person", taskyMeetingId: "1" }).meetingId).toBeUndefined();
    expect(p({ taskyMeeting: "evil", taskyMeetingUrl: "javascript:x" }).meeting).toBeUndefined();
    expect(p({ taskyMeeting: "zoom", taskyMeetingUrl: "javascript:x" }).meetingUrl).toBeUndefined();
    expect(p({}, { hangoutLink: "https://meet.google.com/abc-defg" })).toMatchObject({ meeting: "meet", meetingUrl: "https://meet.google.com/abc-defg" });
    expect(p({ taskyMeeting: "teams" }, { hangoutLink: "https://meet.google.com/abc" }).meeting).toBe("teams");
    // a flag that no longer matches the event is ignored
    expect(p({ taskyTime: "none" }).timeUnset).toBeUndefined();
    expect(readProps({ allDay: true, extendedProperties: { private: { taskyTime: "none" } } }).timeUnset).toBe("all");
    expect(readProps({ allDay: true, extendedProperties: { private: { taskyTime: "noend" } } }).timeUnset).toBeUndefined();
    expect(p({ taskyTime: "noend" }).timeUnset).toBe("end");
    expect(p({ taskyColor: "#ABCDEF" }).colorId).toBe("#abcdef");
  });
});
