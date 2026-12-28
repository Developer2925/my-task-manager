import { describe, expect, it } from "vitest";
import { DEFAULT_ON, OFF, fromAlerts, toAlerts, type AlertForm } from "./alertForm";

describe("alert form", () => {
  it("empty means off and sends []", () => {
    expect(fromAlerts(undefined)).toEqual(OFF);
    expect(toAlerts(OFF)).toEqual({ alerts: [] });
  });
  it("default on sends one in-app alert 10 minutes before", () => {
    expect(toAlerts(DEFAULT_ON).alerts).toEqual([{ minutes: 10, channel: "app" }]);
  });
  it("presets x channels, plus custom rows, deduped", () => {
    const f: AlertForm = { on: true, presets: [0, 60], via: ["app", "email"], custom: [{ key: "a", n: "1", unit: "hours", channel: "app" }, { key: "b", n: "2", unit: "days", channel: "email" }] };
    const r = toAlerts(f).alerts;
    expect(r).toHaveLength(5); // the 1 hour custom row equals a preset one
    expect(r).toContainEqual({ minutes: 2880, channel: "email" });
  });
  it("round-trips a shared preset choice", () => {
    const list = [{ minutes: 0, channel: "app" as const }, { minutes: 1440, channel: "app" as const }, { minutes: 45, channel: "email" as const }];
    const f = fromAlerts(list);
    expect(f.presets).toEqual([0, 1440]);
    expect(f.custom).toHaveLength(1);
    expect(toAlerts(f).alerts).toEqual(expect.arrayContaining(list));
  });
  it("preset channels that differ become custom rows, none lost", () => {
    const list = [{ minutes: 10, channel: "app" as const }, { minutes: 60, channel: "email" as const }];
    const f = fromAlerts(list);
    expect(f.presets).toEqual([]);
    expect(toAlerts(f).alerts).toEqual(expect.arrayContaining(list));
    expect(toAlerts(f).alerts).toHaveLength(2);
  });
  it("rejects bad custom input and empty selection", () => {
    const row = (n: string, unit: "weeks" | "minutes" = "minutes") => ({ ...OFF, on: true, presets: [], custom: [{ key: "x", n, unit, channel: "app" as const }] });
    expect(toAlerts(row("")).error).toBeTruthy();
    expect(toAlerts(row("0")).error).toBeTruthy();
    expect(toAlerts(row("1.5")).error).toBeTruthy();
    expect(toAlerts(row("53", "weeks")).error).toBeTruthy();
    expect(toAlerts({ ...OFF, on: true, presets: [], custom: [] }).error).toBeTruthy();
    expect(toAlerts({ on: true, presets: [10], via: [], custom: [] }).error).toBeTruthy();
  });
  it("caps at 20", () => {
    const custom = Array.from({ length: 21 }, (_, i) => ({ key: `k${i}`, n: String(i + 1), unit: "minutes" as const, channel: "app" as const }));
    expect(toAlerts({ on: true, presets: [], via: ["app"], custom }).error).toMatch(/20/);
  });
});
