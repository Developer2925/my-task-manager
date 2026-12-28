import { describe, expect, it } from "vitest";
import { isStale, restored, shortId } from "./version";

describe("isStale", () => {
  it("is stale only when two real ids differ", () => {
    expect(isStale("abc", "def")).toBe(true);
    expect(isStale("abc", "abc")).toBe(false);
  });
  it("never nags without a real id on both sides", () => {
    expect(isStale("dev", "def")).toBe(false);
    expect(isStale("abc", "dev")).toBe(false);
    expect(isStale("abc", "")).toBe(false);
    expect(isStale("abc", undefined)).toBe(false);
    expect(isStale("abc", { id: "x" })).toBe(false);
  });
});

describe("restored", () => {
  it("notes an update only when the id changed", () => {
    expect(restored("abc", "def")).toBe(true);
    expect(restored("abc", "abc")).toBe(false);
    expect(restored(null, "def")).toBe(false);
    expect(restored("abc", "dev")).toBe(false);
  });
});

describe("shortId", () => {
  it("shows seven characters", () => { expect(shortId("0123456789ab")).toBe("0123456"); });
});
