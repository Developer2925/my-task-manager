import { describe, expect, it } from "vitest";
import { eventBody, mePatch, taskPatch } from "./schemas";
import { chipStyle } from "./palette";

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
