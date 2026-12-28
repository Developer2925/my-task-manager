import { describe, expect, it } from "vitest";
import { alertsSchema, dedupe, eventStartUtc, fireAt, label, needsZone, notificationText, planAlerts, splitMinutes, toMinutes, zonedToUtc, MAX_MIN } from "./alerts";
import { checkCronSecret } from "./cron";
import { buildMail } from "./mail";

describe("alert offsets", () => {
  it("converts a counter and unit to minutes", () => {
    expect(toMinutes(10, "minutes")).toBe(10);
    expect(toMinutes(2, "hours")).toBe(120);
    expect(toMinutes(1, "days")).toBe(1440);
    expect(toMinutes(3, "weeks")).toBe(30240);
  });
  it("splits minutes back to the largest even unit", () => {
    expect(splitMinutes(0)).toEqual({ n: 0, unit: "minutes" });
    expect(splitMinutes(45)).toEqual({ n: 45, unit: "minutes" });
    expect(splitMinutes(60)).toEqual({ n: 1, unit: "hours" });
    expect(splitMinutes(90)).toEqual({ n: 90, unit: "minutes" });
    expect(splitMinutes(2880)).toEqual({ n: 2, unit: "days" });
    expect(splitMinutes(20160)).toEqual({ n: 2, unit: "weeks" });
  });
  it("labels offsets", () => {
    expect(label(0)).toBe("At time of event");
    expect(label(10)).toBe("10 minutes before");
    expect(label(60)).toBe("1 hour before");
    expect(label(1440)).toBe("1 day before");
    expect(label(2880)).toBe("2 days before");
    expect(label(90)).toBe("90 minutes before");
  });
  it("drops duplicates", () => {
    expect(dedupe([{ minutes: 10, channel: "app" }, { minutes: 10, channel: "app" }, { minutes: 10, channel: "email" }])).toHaveLength(2);
  });
  it("schema is strict and bounded", () => {
    expect(alertsSchema.safeParse([{ minutes: 10, channel: "app" }]).success).toBe(true);
    expect(alertsSchema.safeParse([]).success).toBe(true);
    expect(alertsSchema.safeParse([{ minutes: -1, channel: "app" }]).success).toBe(false);
    expect(alertsSchema.safeParse([{ minutes: 1.5, channel: "app" }]).success).toBe(false);
    expect(alertsSchema.safeParse([{ minutes: MAX_MIN + 1, channel: "app" }]).success).toBe(false);
    expect(alertsSchema.safeParse([{ minutes: 5, channel: "sms" }]).success).toBe(false);
    expect(alertsSchema.safeParse([{ minutes: 5, channel: "app", extra: 1 }]).success).toBe(false);
    expect(alertsSchema.safeParse(Array.from({ length: 21 }, (_, i) => ({ minutes: i, channel: "app" }))).success).toBe(false);
  });
});

describe("alert time", () => {
  it("reads wall-clock time in a zone as UTC", () => {
    expect(zonedToUtc("2026-12-18T15:00", "Asia/Tokyo").toISOString()).toBe("2026-12-18T06:00:00.000Z");
    expect(zonedToUtc("2026-12-18T15:00", "America/New_York").toISOString()).toBe("2026-12-18T20:00:00.000Z");
    expect(zonedToUtc("2026-07-01T15:00", "America/New_York").toISOString()).toBe("2026-07-01T19:00:00.000Z");
    expect(zonedToUtc("2026-12-18T15:00", "UTC").toISOString()).toBe("2026-12-18T15:00:00.000Z");
  });
  it("falls back to UTC for a bad zone", () => {
    expect(zonedToUtc("2026-12-18T15:00", "Not/AZone").toISOString()).toBe("2026-12-18T15:00:00.000Z");
  });
  it("subtracts the offset from the event start", () => {
    expect(fireAt("2026-12-18T15:00", false, "Asia/Tokyo", 10).toISOString()).toBe("2026-12-18T05:50:00.000Z");
    expect(fireAt("2026-12-18T15:00", false, "Asia/Tokyo", 0).toISOString()).toBe("2026-12-18T06:00:00.000Z");
    expect(fireAt("2026-12-18T15:00", false, "Asia/Tokyo", 1440).toISOString()).toBe("2026-12-17T06:00:00.000Z");
  });
  it("anchors an all-day event at 09:00", () => {
    expect(eventStartUtc("2026-12-18", true, "Asia/Tokyo").toISOString()).toBe("2026-12-18T00:00:00.000Z");
    expect(fireAt("2026-12-18", true, "Asia/Tokyo", 60).toISOString()).toBe("2026-12-17T23:00:00.000Z");
  });
});

describe("notification text", () => {
  it("names the event, the offset and the start", () => {
    expect(notificationText("Standup", "2026-12-18T15:00", false, 10)).toEqual({ title: "Standup", body: "10 minutes before · Fri 18 Dec, 15:00" });
    expect(notificationText("Dinner", "2026-12-18", true, 0)).toEqual({ title: "Dinner", body: "At time of event · Fri 18 Dec" });
  });
});

describe("cron secret", () => {
  it("accepts only the exact bearer secret", () => {
    expect(checkCronSecret("Bearer s3cret-value", "s3cret-value")).toBe(true);
    expect(checkCronSecret("Bearer wrong", "s3cret-value")).toBe(false);
    expect(checkCronSecret("s3cret-value", "s3cret-value")).toBe(false);
    expect(checkCronSecret(null, "s3cret-value")).toBe(false);
  });
  it("refuses everything when no secret is set", () => {
    expect(checkCronSecret("Bearer ", "")).toBe(false);
    expect(checkCronSecret("Bearer x", "")).toBe(false);
  });
});

describe("email", () => {
  it("builds a plain-text Brevo payload, never HTML", () => {
    const m = buildMail({ email: "from@x.test", name: "My Task Manager" }, "me@x.test", { title: "<b>Standup</b>", body: "10 minutes before · Fri 18 Dec, 15:00" });
    expect(m.sender).toEqual({ email: "from@x.test", name: "My Task Manager" });
    expect(m.to).toEqual([{ email: "me@x.test" }]);
    expect(m.subject).toContain("Standup");
    expect(m.textContent).toContain("10 minutes before");
    expect("htmlContent" in m).toBe(false);
  });
  it("keeps the subject to one short line", () => {
    const m = buildMail({ email: "f@x.test", name: "n" }, "me@x.test", { title: "A\r\nBcc: evil@x.test " + "x".repeat(300), body: "b" });
    expect(m.subject).not.toMatch(/[\r\n]/);
    expect(m.subject.length).toBeLessThanOrEqual(140);
  });
});

describe("event start with its own offset", () => {
  it("uses the offset on a timed start instead of the calendar zone", () => {
    expect(eventStartUtc("2026-12-18T15:00:00+09:00", false, "America/New_York").toISOString()).toBe("2026-12-18T06:00:00.000Z");
    expect(eventStartUtc("2026-12-18T15:00:00Z", false, "Asia/Tokyo").toISOString()).toBe("2026-12-18T15:00:00.000Z");
  });
});

describe("planning an alert sync", () => {
  const now = new Date("2026-12-18T00:00:00Z"); // 09:00 in Tokyo
  const ev = { title: "Standup", start: "2026-12-18T15:00:00+09:00", allDay: false };
  const old = (o = {}) => ({ minutes: 10, channel: "app" as const, eventStart: ev.start, allDay: false, eventTitle: "Standup", sentAt: null, ...o });
  it("schedules a future alert", () => {
    const p = planAlerts([], [{ minutes: 10, channel: "app" }], ev, "Asia/Tokyo", now);
    expect(p.remove).toEqual([]);
    expect(p.write).toHaveLength(1);
    expect(p.write[0]).toMatchObject({ minutes: 10, channel: "app", sentAt: null, eventStart: ev.start, eventTitle: "Standup" });
    expect(p.write[0].fireAt.toISOString()).toBe("2026-12-18T05:50:00.000Z");
    expect(p.write[0].purgeAt.getTime()).toBeGreaterThan(new Date("2026-12-24T00:00:00Z").getTime());
  });
  it("stores an alert whose time has passed as already handled, so it never fires", () => {
    const late = new Date("2026-12-18T05:55:00Z");
    const p = planAlerts([], [{ minutes: 10, channel: "app" }], ev, "Asia/Tokyo", late);
    expect(p.write[0].sentAt).toEqual(late);
  });
  it("removes what is no longer wanted", () => {
    const p = planAlerts([old(), old({ minutes: 60, channel: "email" })], [{ minutes: 10, channel: "app" }], ev, "Asia/Tokyo", now);
    expect(p.remove).toEqual([{ minutes: 60, channel: "email" }]);
  });
  it("keeps an alert already sent when the event did not move, and refreshes the title", () => {
    const sent = new Date("2026-12-18T05:50:10Z");
    const p = planAlerts([old({ sentAt: sent })], [{ minutes: 10, channel: "app" }], { ...ev, title: "Standup (moved room)" }, "Asia/Tokyo", new Date("2026-12-18T06:30:00Z"));
    expect(p.write[0].sentAt).toEqual(sent);
    expect(p.write[0].eventTitle).toBe("Standup (moved room)");
  });
  it("re-arms a sent alert when the event moves to the future", () => {
    const moved = { ...ev, start: "2026-12-19T15:00:00+09:00" };
    const p = planAlerts([old({ sentAt: new Date("2026-12-18T05:50:10Z") })], [{ minutes: 10, channel: "app" }], moved, "Asia/Tokyo", new Date("2026-12-18T06:30:00Z"));
    expect(p.write[0].sentAt).toBeNull();
    expect(p.write[0].fireAt.toISOString()).toBe("2026-12-19T05:50:00.000Z");
  });
});

describe("when a zone is needed", () => {
  it("only for all-day or offset-less starts", () => {
    expect(needsZone("2026-12-18", true)).toBe(true);
    expect(needsZone("2026-12-18T15:00", false)).toBe(true);
    expect(needsZone("2026-12-18T15:00:00+09:00", false)).toBe(false);
  });
});
