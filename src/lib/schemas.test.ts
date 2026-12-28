import { describe, expect, it } from "vitest";
import { eventBody, mePatch, notificationsDelete, taskPatch, workPut } from "./schemas";
import { chipStyle, parseHex } from "./palette";

const ev = { accountId: "a".repeat(24), calendarId: "primary", title: "Clinic", allDay: false, start: "2026-12-18T09:00", end: "2026-12-18T10:00" };

describe("colours", () => {
  it("accepts Google's colour ids 1 to 11 and null (default)", () => {
    for (const c of ["1", "6", "11", null]) expect(eventBody.safeParse({ ...ev, colorId: c }).success).toBe(true);
    expect(eventBody.safeParse(ev).success).toBe(true); // not selected -> default
  });
  it("rejects anything else", () => {
    for (const c of ["0", "12", "red", 3]) {
      expect(eventBody.safeParse({ ...ev, colorId: c }).success).toBe(false);
      expect(taskPatch.safeParse({ color: c }).success).toBe(false);
    }
  });
  it("falls back to the account colour when none or unknown", () => {
    expect(chipStyle(null, 2).color).toBe("var(--acc-2)");
    expect(chipStyle("99", 2).color).toBe("var(--acc-2)");
    expect(chipStyle("9", 2).color).toBe("var(--ev-9)");
  });
});

describe("custom hex colours", () => {
  it("events accept #rrggbb only", () => {
    for (const c of ["#1a2b3c", "#FFAA00"]) expect(eventBody.safeParse({ ...ev, colorId: c }).success).toBe(true);
    for (const c of ["#12345", "#1234567", "#gggggg", "1a2b3c", "red", "url(x)", "#1a2b3c;x"]) expect(eventBody.safeParse({ ...ev, colorId: c }).success).toBe(false);
  });
  it("tasks stay on the eleven presets", () => expect(taskPatch.safeParse({ color: "#1a2b3c" }).success).toBe(false));
  it("parseHex cleans typed input", () => {
    expect(parseHex("#ABC")).toBe("#aabbcc");
    expect(parseHex(" 1a2b3c ")).toBe("#1a2b3c");
    for (const v of ["", "#12", "#12345", "zzzzzz", "#1a2b3c4"]) expect(parseHex(v)).toBeNull();
  });
  it("chip uses the hex, never an unvalidated string", () => {
    expect(chipStyle("#1a2b3c", 2).color).toContain("#1a2b3c");
    expect(chipStyle("#zz", 2).color).toBe("var(--acc-2)");
  });
});

describe("settings time zone", () => {
  const tz = (v: string) => mePatch.safeParse({ settings: { timeZone: v } }).success;
  it("accepts an IANA zone and empty (= follow the device)", () => {
    expect(tz("Asia/Tokyo")).toBe(true);
    expect(tz("")).toBe(true);
  });
  it("rejects unknown zones", () => {
    expect(tz("Mars/Base")).toBe(false);
  });
});

describe("commute", () => {
  const day = (commute: unknown) => workPut.safeParse({ kind: "full", commute }).success;
  it("accepts 0 to 100000 and defaults to 0", () => {
    expect(day(0)).toBe(true);
    expect(day(420)).toBe(true);
    expect(workPut.parse({ kind: "full" }).commute).toBe(0);
  });
  it("rejects negative, huge, and non-number values", () => {
    expect(day(-1)).toBe(false);
    expect(day(100_001)).toBe(false);
    expect(day("420")).toBe(false);
  });
  it("fare setting is bounded", () => {
    const f = (v: unknown) => mePatch.safeParse({ settings: { commuteFare: v } }).success;
    expect([f(210), f(0), f(-5), f(50_001)]).toEqual([true, true, false, false]);
  });
});

describe("notificationsDelete", () => {
  it("takes 1 to 100 ids and nothing else", () => {
    expect(notificationsDelete.safeParse({ ids: ["a".repeat(24)] }).success).toBe(true);
    expect(notificationsDelete.safeParse({ ids: [] }).success).toBe(false);
    expect(notificationsDelete.safeParse({ ids: Array(101).fill("a".repeat(24)) }).success).toBe(false);
    expect(notificationsDelete.safeParse({ ids: ["a".repeat(24)], all: true }).success).toBe(false);
    expect(notificationsDelete.safeParse({ ids: ["x".repeat(41)] }).success).toBe(false);
  });
});
