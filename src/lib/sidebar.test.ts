import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWarmth, sidebarCollapsed, sidebarCookie } from "./sidebar";

describe("sidebar cookie", () => {
  it("is collapsed only for the exact closed value", () => {
    expect(sidebarCollapsed("closed")).toBe(true);
    for (const v of [undefined, "", "open", "Closed", "1", "closed; x"]) expect(sidebarCollapsed(v)).toBe(false);
  });
  it("round-trips both states and lasts a year", () => {
    for (const c of [true, false]) {
      const s = sidebarCookie(c);
      expect(sidebarCollapsed(s.split(";")[0].split("=")[1])).toBe(c);
      expect(s).toContain("max-age=31536000");
      expect(s).toContain("samesite=lax");
    }
  });
});

describe("tooltip warmth", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("warms after the delay, not before", () => {
    const set = vi.fn();
    createWarmth(set, 300).enter();
    vi.advanceTimersByTime(299);
    expect(set).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(set).toHaveBeenLastCalledWith(true);
  });
  it("never warms when the pointer only passes over", () => {
    const set = vi.fn();
    const w = createWarmth(set, 300);
    w.enter(); vi.advanceTimersByTime(100); w.leave();
    vi.advanceTimersByTime(1000);
    expect(set).not.toHaveBeenCalled();
  });
  it("stays warm from one item to the next, then cools", () => {
    const set = vi.fn();
    const w = createWarmth(set, 300);
    w.enter(); vi.advanceTimersByTime(300);
    w.leave(); vi.advanceTimersByTime(100); w.enter(); vi.advanceTimersByTime(1000);
    expect(set.mock.calls).toEqual([[true]]);
    w.leave(); vi.advanceTimersByTime(300);
    expect(set).toHaveBeenLastCalledWith(false);
  });
});
