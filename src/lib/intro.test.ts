import { describe, expect, it } from "vitest";
import { INTRO_COOKIE, flight, introCookie, introFlag } from "./intro";

describe("intro flag cookie", () => {
  it("is a short-lived flag the page can clear (not HttpOnly)", () => {
    const c = introCookie(false);
    expect(c).toBe(`${INTRO_COOKIE}=1; Path=/; SameSite=Lax; Max-Age=60`);
    expect(c).not.toMatch(/HttpOnly/i);
  });
  it("adds Secure in production", () => {
    expect(introCookie(true)).toMatch(/; Secure$/);
  });
  it("only the exact value 1 turns the intro on", () => {
    expect(introFlag("1")).toBe(true);
    for (const v of [undefined, "", "0", "true", "11", " 1"]) expect(introFlag(v)).toBe(false);
  });
});

describe("flight", () => {
  const rect = (x: number, y: number, width: number, height: number) => ({ left: x, top: y, width, height });
  it("moves the lockup centre onto the target centre and scales to its width", () => {
    const f = flight(rect(500, 300, 400, 200), rect(16, 19, 100, 32));
    expect(f.x).toBe(66 - 700);
    expect(f.y).toBe(35 - 400);
    expect(f.scale).toBe(0.25);
  });
  it("falls back to a small lift and fade when there is no target", () => {
    expect(flight(rect(0, 0, 400, 200), null)).toEqual({ x: 0, y: -12, scale: 0.9, fade: true });
    expect(flight(rect(0, 0, 400, 200), rect(0, 0, 0, 0))).toEqual({ x: 0, y: -12, scale: 0.9, fade: true });
  });
});
