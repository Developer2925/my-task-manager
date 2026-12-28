import { describe, expect, it } from "vitest";
import { isPushEndpoint, pushSubSchema } from "./push";

describe("push endpoint allowlist", () => {
  it("accepts the browser push services", () => {
    for (const u of [
      "https://fcm.googleapis.com/fcm/send/abc",
      "https://updates.push.services.mozilla.com/wpush/v2/abc",
      "https://web.push.apple.com/QGx",
      "https://wns2-par02p.notify.windows.com/w/?token=x",
    ]) expect(isPushEndpoint(u)).toBe(true);
  });
  it("refuses anything else, so the server cannot be pointed at other hosts", () => {
    for (const u of [
      "http://fcm.googleapis.com/fcm/send/abc",
      "https://evil.example.com/x",
      "https://fcm.googleapis.com.evil.example.com/x",
      "https://127.0.0.1/x",
      "https://localhost/x",
      "https://user:pw@fcm.googleapis.com/x",
      "https://notify.windows.com.evil.test/x",
      "javascript:alert(1)",
      "not a url",
    ]) expect(isPushEndpoint(u)).toBe(false);
  });
});

describe("push subscription body", () => {
  const ok = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", keys: { p256dh: "BNc-_abcDEF123", auth: "xyz_-123" } };
  it("takes a well-formed subscription", () => {
    expect(pushSubSchema.safeParse(ok).success).toBe(true);
  });
  it("is strict about shape and size", () => {
    expect(pushSubSchema.safeParse({ ...ok, extra: 1 }).success).toBe(false);
    expect(pushSubSchema.safeParse({ ...ok, endpoint: "https://evil.example.com/x" }).success).toBe(false);
    expect(pushSubSchema.safeParse({ ...ok, keys: { p256dh: "has space", auth: "x" } }).success).toBe(false);
    expect(pushSubSchema.safeParse({ ...ok, keys: { p256dh: "a".repeat(201), auth: "x" } }).success).toBe(false);
  });
});
