import { describe, expect, it } from "vitest";
import { hasQuickAdd, parseQuick } from "./quickadd";

const fri = new Date(2026, 11, 18); // Fri 18 Dec 2026

describe("parseQuick", () => {
  it("parses labels, priority, time and day", () => {
    expect(parseQuick("Pay rent #home !high 17:30 tomorrow", fri)).toEqual({
      title: "Pay rent", labels: ["home"], priority: "high", due: "2026-12-19", dueTime: "17:30",
    });
  });
  it("weekday name means the next one", () => expect(parseQuick("Call lab mon", fri).due).toBe("2026-12-21"));
  it("same weekday means next week", () => expect(parseQuick("Review fri", fri).due).toBe("2026-12-25"));
  it("time alone means today", () => expect(parseQuick("Stand-up 09:30", fri).due).toBe("2026-12-18"));
  it("leaves plain text alone", () => {
    const q = parseQuick("Order gloves and masks", fri);
    expect(q).toEqual({ title: "Order gloves and masks", labels: [], priority: "normal", due: null, dueTime: null });
  });
});

describe("hasQuickAdd", () => {
  it("shows on the task, calendar and work pages", () => {
    for (const p of ["/today", "/tasks", "/calendar", "/work"]) expect(hasQuickAdd(p)).toBe(true);
  });
  it("stays off the other pages and lookalike paths", () => {
    for (const p of ["/expenses", "/notifications", "/settings", "/settings/work", "/", "/login", "/tasksx"]) expect(hasQuickAdd(p)).toBe(false);
  });
});
