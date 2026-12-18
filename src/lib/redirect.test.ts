import { describe, expect, it } from "vitest";
import { redirectTo } from "./redirect";

describe("redirectTo", () => {
  it("returns a 302 whose headers can still take a Set-Cookie (Response.redirect is immutable)", () => {
    const res = redirectTo("http://localhost:3000/today");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("http://localhost:3000/today");
    expect(() => res.headers.append("set-cookie", "sid=x; Path=/")).not.toThrow();
    expect(res.headers.get("set-cookie")).toContain("sid=x");
  });
  it("shows the failure the old helper had", () => {
    expect(() => Response.redirect("http://localhost:3000/x", 302).headers.append("set-cookie", "a=b")).toThrow();
  });
});
