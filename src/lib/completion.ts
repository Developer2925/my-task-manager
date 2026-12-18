// Completion record for finished tasks: how much got done, and why not all of it.
export const REASONS = [
  { id: "info", label: "Insufficient information" },
  { id: "time", label: "Ran out of time" },
  { id: "blocked", label: "Blocked by someone else" },
  { id: "approval", label: "Waiting for approval" },
  { id: "priority", label: "Priority changed" },
  { id: "other", label: "Other" },
] as const;
export type ReasonId = (typeof REASONS)[number]["id"];
export const REASON_IDS = REASONS.map((r) => r.id) as unknown as [ReasonId, ...ReasonId[]];
export const reasonLabel = (id?: string | null) => REASONS.find((r) => r.id === id)?.label ?? "";
export const NEED_REASON = "Say why the task is not 100% complete.";

export interface CompletionIn { status: string; completion?: number | null; reason?: ReasonId | null; reasonNote?: string | null }
export interface CompletionOut { completion: number | null; reason: ReasonId | null; reasonNote: string }

/** Normalises the completion fields after any write. Returns null when a partly done task has no reason. */
export function settleCompletion(t: CompletionIn): CompletionOut | null {
  if (t.status !== "done") return { completion: null, reason: null, reasonNote: "" };
  const completion = t.completion ?? 100;
  if (completion >= 100) return { completion: 100, reason: null, reasonNote: "" };
  if (!t.reason) return null;
  return { completion, reason: t.reason, reasonNote: t.reasonNote ?? "" };
}
