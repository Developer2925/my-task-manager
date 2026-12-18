import { afterEach, describe, expect, it } from "vitest";
import { env } from "./env";
import nextConfig from "../../next.config";

const keep = { ...process.env };
afterEach(() => {
  process.env = { ...keep };
});

describe("dev login gate", () => {
  it("is on for a local app without Google credentials", () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    process.env.APP_URL = "http://localhost:3000";
    expect(env.devLogin).toBe(true);
  });
  it("is off when the app is served from a non-local URL", () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    process.env.APP_URL = "https://tasks.example.com";
    expect(env.devLogin).toBe(false);
  });
  it("is off when Google credentials are set", () => {
    process.env.GOOGLE_CLIENT_ID = "x";
    process.env.GOOGLE_CLIENT_SECRET = "y";
    process.env.APP_URL = "http://localhost:3000";
    expect(env.devLogin).toBe(false);
  });
});

describe("response headers", () => {
  it("sets CSP framing/base/form limits and HSTS", async () => {
    const rules = await nextConfig.headers!();
    const h = Object.fromEntries(rules[0].headers.map((x) => [x.key, x.value]));
    expect(h["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(h["Content-Security-Policy"]).toContain("base-uri 'self'");
    expect(h["Content-Security-Policy"]).toContain("form-action 'self'");
    expect(h["Content-Security-Policy"]).toContain("object-src 'none'");
    expect(h["Strict-Transport-Security"]).toMatch(/max-age=\d+/);
  });
});
