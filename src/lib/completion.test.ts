import { describe, expect, it } from "vitest";
import { settleCompletion, reasonLabel, REASONS } from "./completion";

describe("settleCompletion", () => {
  it("open tasks carry no completion data", () =>
    expect(settleCompletion({ status: "doing", completion: 40, reason: "info", reasonNote: "x" })).toEqual({ completion: null, reason: null, reasonNote: "" }));
  it("done with nothing recorded means 100", () =>
    expect(settleCompletion({ status: "done" })).toEqual({ completion: 100, reason: null, reasonNote: "" }));
  it("100% drops a stale reason", () =>
    expect(settleCompletion({ status: "done", completion: 100, reason: "time", reasonNote: "old" })).toEqual({ completion: 100, reason: null, reasonNote: "" }));
  it("partial completion needs a reason", () => expect(settleCompletion({ status: "done", completion: 60 })).toBeNull());
  it("partial completion keeps reason and note", () =>
    expect(settleCompletion({ status: "done", completion: 60, reason: "info", reasonNote: "Waiting on the lab" })).toEqual({ completion: 60, reason: "info", reasonNote: "Waiting on the lab" }));
  it("0% is allowed with a reason", () => expect(settleCompletion({ status: "done", completion: 0, reason: "priority" })?.completion).toBe(0));
});

describe("reasonLabel", () => {
  it("labels every reason", () => REASONS.forEach((r) => expect(reasonLabel(r.id)).toBe(r.label)));
  it("is empty for none", () => expect(reasonLabel(null)).toBe(""));
});
