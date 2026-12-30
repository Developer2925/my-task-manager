import { describe, expect, it } from "vitest";
import { BAR, barColor } from "./themeColor";

describe("barColor", () => {
  it("follows a forced theme whatever the phone says", () => {
    expect(barColor("dark", false)).toBe(BAR.dark);
    expect(barColor("light", true)).toBe(BAR.light);
  });
  it("follows the phone for system, or when no theme is set", () => {
    for (const t of ["system", undefined]) {
      expect(barColor(t, true)).toBe(BAR.dark);
      expect(barColor(t, false)).toBe(BAR.light);
    }
  });
});
