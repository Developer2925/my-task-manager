import { describe, expect, it } from "vitest";
import { normTime } from "./util";

describe("normTime", () => {
  it("accepts loose forms", () => {
    expect(normTime("9")).toBe("09:00");
    expect(normTime("930")).toBe("09:30");
    expect(normTime("9:5x")).toBeNull();
    expect(normTime("21:45")).toBe("21:45");
    expect(normTime("")).toBe("");
  });
  it("rejects out of range", () => {
    expect(normTime("24:00")).toBeNull();
    expect(normTime("12:60")).toBeNull();
    expect(normTime("abc")).toBeNull();
  });
});

import { endAfterStartDate, endAfterStartTime } from "./util";
describe("keep event length", () => {
  it("moves the end date with the start", () => {
    expect(endAfterStartDate("2026-12-18", "2026-12-18", "2026-12-17")).toBe("2026-12-17");
    expect(endAfterStartDate("2026-12-18", "2026-12-20", "2026-12-17")).toBe("2026-12-19");
    expect(endAfterStartDate("", "", "2026-12-17")).toBe("2026-12-17");
  });
  it("moves the end time on the same day only", () => {
    expect(endAfterStartTime("09:00", "10:00", "14:30", true)).toBe("15:30");
    expect(endAfterStartTime("09:00", "10:00", "23:30", true)).toBe("10:00");
    expect(endAfterStartTime("09:00", "10:00", "14:30", false)).toBe("10:00");
  });
});
