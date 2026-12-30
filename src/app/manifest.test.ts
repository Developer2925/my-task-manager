import { describe, expect, it } from "vitest";
import manifest from "./manifest";

describe("web app manifest", () => {
  // Chrome on Android paints the installed app's bottom bar with this one colour and has no dark variant.
  // Without it the bar follows the phone's light or dark mode; the top bar follows the page's theme-color tags.
  it("has no theme_color", () => {
    expect(manifest()).not.toHaveProperty("theme_color");
  });
});
