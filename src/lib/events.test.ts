import { describe, expect, it } from "vitest";
import { privateProps, readProps, safeUrl, needsMeet } from "./eventProps";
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
    expect(privateProps({ meeting: null, timeUnset: null, colorId: "3" }, true)).toEqual({ taskyMeeting: null, taskyMeetingUrl: null, taskyTime: null, taskyColor: null });
    expect(privateProps({}, true)).toBeUndefined();
  });
  it("a link only goes with Teams or Zoom", () => {
    expect(privateProps({ meeting: "person", meetingUrl: "https://x.test/a" }, true)?.taskyMeetingUrl).toBeNull();
    expect(privateProps({ meeting: "meet", meetingUrl: "https://meet.google.com/a" }, true)?.taskyMeetingUrl).toBeNull();
  });
  it("time flags are stored under short names", () => {
    expect(privateProps({ timeUnset: "all" }, false)).toEqual({ taskyTime: "none" });
    expect(privateProps({ timeUnset: "end" }, false)).toEqual({ taskyTime: "noend" });
  });
  it("Meet link is requested only when the event has none", () => {
    expect(needsMeet({ meeting: "meet" })).toBe(true);
    expect(needsMeet({ meeting: "meet", meetingUrl: "https://meet.google.com/abc" })).toBe(false);
    expect(needsMeet({ meeting: "zoom" })).toBe(false);
    expect(needsMeet({})).toBe(false);
  });
  it("reads properties back and distrusts them", () => {
    const p = (private_: Record<string, string>, extra = {}) => readProps({ allDay: false, extendedProperties: { private: private_ }, ...extra });
    expect(p({ taskyMeeting: "zoom", taskyMeetingUrl: "https://zoom.us/j/1" })).toMatchObject({ meeting: "zoom", meetingUrl: "https://zoom.us/j/1" });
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
