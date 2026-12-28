import { createHmac, createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { publishAlert, verifyQstash } from "./qstash";

const URL_ = "https://app.test/api/qstash/alert";
const KEY = "current-signing-key";
const NEXT = "next-signing-key";
const NOW = 1_800_000_000;
const b64 = (o: unknown) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
const bodyHash = (body: string) => createHash("sha256").update(body).digest("base64url");

function jwt(body: string, over: Record<string, unknown> = {}, key = KEY, alg = "HS256") {
  const head = b64({ alg, typ: "JWT" });
  const claims = b64({ iss: "Upstash", sub: URL_, exp: NOW + 300, nbf: NOW - 5, iat: NOW - 5, jti: "x", body: bodyHash(body), ...over });
  const sig = createHmac("sha256", key).update(`${head}.${claims}`).digest("base64url");
  return `${head}.${claims}.${sig}`;
}
const check = (sig: string | null, body: string, keys: string[] = [KEY, NEXT], now = NOW) => verifyQstash(sig, body, URL_, keys, now);

describe("QStash signature", () => {
  const body = '{"alertId":"65f0c0ffee0000000000abcd"}';
  it("accepts a valid token with the current or the next key", () => {
    expect(check(jwt(body), body)).toBe(true);
    expect(check(jwt(body, {}, NEXT), body)).toBe(true);
  });
  it("rejects a wrong key, a changed body and a different URL", () => {
    expect(check(jwt(body, {}, "other"), body)).toBe(false);
    expect(check(jwt(body), body + " ")).toBe(false);
    expect(check(jwt(body, { sub: "https://evil.test/api/qstash/alert" }), body)).toBe(false);
  });
  it("rejects expired, not-yet-valid and foreign-issuer tokens", () => {
    expect(check(jwt(body), body, [KEY], NOW + 400)).toBe(false);
    expect(check(jwt(body, { nbf: NOW + 100 }), body)).toBe(false);
    expect(check(jwt(body, { iss: "someone" }), body)).toBe(false);
  });
  it("rejects alg none, malformed and missing tokens, and no keys", () => {
    expect(check(jwt(body, {}, KEY, "none"), body)).toBe(false);
    expect(check("a.b", body)).toBe(false);
    expect(check("a.b.c.d", body)).toBe(false);
    expect(check(null, body)).toBe(false);
    expect(check(jwt(body), body, [])).toBe(false);
    expect(check(jwt(body), body, [""])).toBe(false);
  });
});

describe("publishAlert", () => {
  const id = "65f0c0ffee0000000000abcd";
  const fire = new Date((NOW + 3600) * 1000);
  function fake(status = 200) {
    const calls: { url: string; init: RequestInit }[] = [];
    const f = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return new Response("{}", { status }); }) as unknown as typeof fetch;
    return { calls, f };
  }
  const cfg = { token: "tok", baseUrl: "https://qstash.test", destination: URL_ };
  it("schedules a delayed call to our receiver", async () => {
    const { calls, f } = fake();
    expect(await publishAlert(id, fire, new Date(NOW * 1000), cfg, f)).toBe(true);
    expect(calls[0].url).toBe(`https://qstash.test/v2/publish/${URL_}`);
    const h = calls[0].init.headers as Record<string, string>;
    expect(h.Authorization).toBe("Bearer tok");
    expect(h["Upstash-Not-Before"]).toBe(String(NOW + 3600));
    expect(calls[0].init.body).toBe(JSON.stringify({ alertId: id }));
  });
  it("does nothing without a token, for past or far-off times", async () => {
    const { calls, f } = fake();
    expect(await publishAlert(id, fire, new Date(NOW * 1000), { ...cfg, token: "" }, f)).toBe(false);
    expect(await publishAlert(id, new Date((NOW - 1) * 1000), new Date(NOW * 1000), cfg, f)).toBe(false);
    expect(await publishAlert(id, new Date((NOW + 8 * 86400) * 1000), new Date(NOW * 1000), cfg, f)).toBe(false);
    expect(calls).toHaveLength(0);
  });
  it("reports a failed publish instead of throwing", async () => {
    expect(await publishAlert(id, fire, new Date(NOW * 1000), cfg, fake(500).f)).toBe(false);
    const boom = (async () => { throw new Error("net"); }) as unknown as typeof fetch;
    expect(await publishAlert(id, fire, new Date(NOW * 1000), cfg, boom)).toBe(false);
  });
});
