import { describe, expect, it } from "vitest";
import { toGoogle } from "./google";

describe("Google event body: reminders", () => {
  it("a new event with no reminder opts out of the calendar's default reminders", () => {
    expect(toGoogle({ title: "x" }).reminders).toEqual({ useDefault: false });
  });
  it("a task reminder is still sent as a popup override", () => {
    expect(toGoogle({ title: "x", remindMin: 10 }).reminders).toEqual({ useDefault: false, overrides: [{ method: "popup", minutes: 10 }] });
  });
  it("editing an existing event also drops the calendar's default reminders, never custom ones", () => {
    // PATCH merges objects: useDefault:false stays off the overrides, so reminders set in Google survive.
    expect(toGoogle({ title: "x" }, true).reminders).toEqual({ useDefault: false });
  });
});
