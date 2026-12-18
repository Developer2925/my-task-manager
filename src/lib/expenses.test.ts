import { describe, expect, it } from "vitest";
import { expenseTotals, nextStatus, statusLabel, categoryLabel } from "./expenses";
import { expenseBody, expensePatch } from "./schemas";

const e = (amount: number, status: "claim" | "submitted" | "reimbursed") => ({ amount, status });

describe("expenseTotals", () => {
  it("splits money and counts by claim status", () => {
    const t = expenseTotals([e(1880, "claim"), e(1300, "claim"), e(6420, "submitted"), e(9800, "reimbursed")]);
    expect(t).toEqual({ claim: 3180, submitted: 6420, reimbursed: 9800, total: 19400, nClaim: 2, nSubmitted: 1, nReimbursed: 1, n: 4 });
  });
  it("empty list is all zero", () => expect(expenseTotals([]).total).toBe(0));
});

describe("status flow", () => {
  it("moves claim to submitted to reimbursed, then back to claim", () => {
    expect([nextStatus("claim"), nextStatus("submitted"), nextStatus("reimbursed")]).toEqual(["submitted", "reimbursed", "claim"]);
  });
  it("labels", () => {
    expect([statusLabel("claim"), categoryLabel("transport"), categoryLabel("nope")]).toEqual(["To claim", "Transport", "Other"]);
  });
});

describe("expense schema", () => {
  const ok = { date: "2026-12-17", title: "Taxi", amount: 1880, category: "transport", status: "claim" };
  it("accepts a valid expense and defaults the note", () => {
    expect(expenseBody.parse(ok).note).toBe("");
  });
  it("rejects bad dates, amounts, enums and extra keys", () => {
    for (const bad of [{ date: "17/12/2026" }, { amount: -1 }, { amount: 10_000_001 }, { amount: "5" }, { title: "  " }, { title: "x".repeat(121) }, { category: "yacht" }, { status: "paid" }, { userId: "x" }]) {
      expect(expenseBody.safeParse({ ...ok, ...bad }).success).toBe(false);
    }
  });
  it("patch allows a single field but not unknown keys", () => {
    expect(expensePatch.safeParse({ status: "submitted" }).success).toBe(true);
    expect(expensePatch.safeParse({ admin: true }).success).toBe(false);
  });
});
