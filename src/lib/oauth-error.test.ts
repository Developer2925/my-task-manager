import { describe, expect, it } from "vitest";
import { oauthFailure } from "./oauth-error";

describe("oauthFailure", () => {
  it("separates database, config, google and other failures", () => {
    expect(oauthFailure(new Error("Server selection timed out after 5000 ms"))).toBe("oauth_db");
    expect(oauthFailure(new Error("connect ECONNREFUSED 127.0.0.1:27017"))).toBe("oauth_db");
    expect(oauthFailure(new Error("Missing env TOKEN_ENC_KEY"))).toBe("oauth_config");
    expect(oauthFailure(Object.assign(new Error("invalid_client"), { grant: "invalid_client" }))).toBe("oauth_google");
    expect(oauthFailure(Object.assign(new Error("redirect_uri_mismatch"), { grant: "redirect_uri_mismatch" }))).toBe("oauth_google");
    expect(oauthFailure(new Error("boom"))).toBe("oauth");
    expect(oauthFailure("nope")).toBe("oauth");
  });
});
