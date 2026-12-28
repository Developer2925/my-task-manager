import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

// Runs public/sw.js against a fake worker scope and fires a push at it.
function run(payload: unknown, windows: { postMessage: (m: unknown) => void }[] = []) {
  const listeners: Record<string, (e: unknown) => void> = {};
  const waits: Promise<unknown>[] = [];
  const asked: unknown[] = [];
  const shown: { title: string; opts: { data: { url: string }; body: string } }[] = [];
  const self = {
    addEventListener: (t: string, f: (e: unknown) => void) => { listeners[t] = f; },
    registration: { showNotification: (title: string, opts: never) => { shown.push({ title, opts }); return Promise.resolve(); } },
    clients: { matchAll: (o: unknown) => { asked.push(o); return Promise.resolve(windows); } },
    location: { origin: "https://app.test" },
    skipWaiting() {},
  };
  runInNewContext(readFileSync("public/sw.js", "utf8"), { self, URL });
  listeners.push({ data: { json: () => payload }, waitUntil: (p: Promise<unknown>) => waits.push(p) });
  return { shown: shown[0], asked, done: Promise.all(waits) };
}
const pushed = (payload: unknown) => run(payload).shown;

describe("service worker push", () => {
  it("tells every open window so the page can refresh at once", async () => {
    const got: unknown[] = [];
    const r = run({ title: "T" }, [{ postMessage: (m) => got.push(m) }, { postMessage: (m) => got.push(m) }]);
    await r.done;
    expect(r.asked).toEqual([{ type: "window", includeUncontrolled: true }]);
    expect(got).toEqual([{ type: "tasky:push" }, { type: "tasky:push" }]);
  });
  it("still shows the notification when a window cannot be reached", async () => {
    const r = run({ title: "T" }, [{ postMessage: () => { throw new Error("closed"); } }]);
    await expect(r.done).resolves.toBeDefined();
    expect(r.shown.title).toBe("T");
  });
  it("keeps a same-site path", () => {
    expect(pushed({ title: "T", body: "B", url: "/notifications" }).opts.data.url).toBe("/notifications");
  });
  it.each(["https://evil.test", "//evil.test", "/\\evil.test", "javascript:alert(1)", 5, undefined])("falls back for %s", (url) => {
    expect(pushed({ title: "T", body: "B", url }).opts.data.url).toBe("/notifications");
  });
  it("uses the white-on-transparent badge Android needs for the status bar", () => {
    expect((pushed({ title: "T", body: "B" }).opts as unknown as { badge: string }).badge).toBe("/icons/badge-96.png");
  });
  it("clips long text and defaults the title", () => {
    const n = pushed({ body: "x".repeat(1000) });
    expect(n.title).toBe("tasky");
    expect(n.opts.body).toHaveLength(240);
  });
});
