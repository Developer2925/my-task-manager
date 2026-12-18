import { describe, expect, it } from "vitest";
import { open, seal } from "./crypto";

describe("seal/open", () => {
  it("round trips", () => expect(open(seal("refresh-token"))).toBe("refresh-token"));
  it("uses a fresh iv", () => expect(seal("x")).not.toBe(seal("x")));
  it("rejects tampering", () => {
    const [iv, tag, ct] = seal("secret").split(".");
    const bad = `${iv}.${tag}.${ct.slice(0, -2)}AA`;
    expect(() => open(bad)).toThrow();
  });
  it("rejects garbage", () => expect(() => open("nope")).toThrow());
});
