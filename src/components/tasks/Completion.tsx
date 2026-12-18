"use client";
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input } from "@/components/ui/Field";
import { api, refresh } from "@/lib/client/api";
import { NEED_REASON, REASONS, type ReasonId } from "@/lib/completion";
import type { TaskView } from "@/lib/types";

export interface Done { completion: number; reason: ReasonId | ""; reasonNote: string }
export const doneOf = (t?: TaskView | null): Done => ({ completion: t?.completion ?? 100, reason: t?.reason ?? "", reasonNote: t?.reasonNote ?? "" });
export const doneBody = (d: Done) => (d.completion >= 100 ? { completion: 100, reason: null, reasonNote: "" } : { completion: d.completion, reason: d.reason || null, reasonNote: d.reasonNote.trim() });
export const doneError = (d: Done) => (d.completion < 100 && !d.reason ? NEED_REASON : "");

/** Percentage slider, plus a required reason when the task is not fully done. */
export function CompletionFields({ value, onChange, error }: { value: Done; onChange: (v: Done) => void; error?: string }) {
  const partial = value.completion < 100;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between"><label htmlFor="completion" className="text-xs font-medium text-text-2">Completion</label><span className="mono text-sm font-medium">{value.completion}%</span></div>
        <input id="completion" type="range" min={0} max={100} step={5} value={value.completion} onChange={(e) => onChange({ ...value, completion: Number(e.target.value) })} className="h-6 w-full accent-[var(--accent)]" />
      </div>
      {partial && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Why not 100%?" error={error}>{(id) => <Dropdown<ReasonId | ""> id={id} value={value.reason} onChange={(v) => onChange({ ...value, reason: v })} options={[...(value.reason ? [] : [{ value: "" as const, label: "Choose a reason" }]), ...REASONS.map((r) => ({ value: r.id, label: r.label }))]} />}</Field>
          <Field label="Details" hint="Optional">{(id) => <Input id={id} value={value.reasonNote} maxLength={300} onChange={(e) => onChange({ ...value, reasonNote: e.target.value })} />}</Field>
        </div>
      )}
    </div>
  );
}

/** Asks for completion before a task is marked done from a card or row. */
export function useCompleter() {
  const [task, setTask] = useState<TaskView | null>(null);
  const [d, setD] = useState<Done>(doneOf());
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => setTask(null);
  async function confirm() {
    if (!task) return;
    const bad = doneError(d);
    if (bad) return setErr(bad);
    setBusy(true);
    try {
      await api(`/api/tasks/${task._id}`, "PATCH", { status: "done", ...doneBody(d) });
      await refresh("/api/tasks");
      close();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const node = (
    <Dialog open={!!task} onClose={close} title="Complete task">
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void confirm(); }}>
        <p className="text-sm font-medium">{task?.title}</p>
        <CompletionFields value={d} onChange={(v) => { setD(v); setErr(""); }} error={err || undefined} />
        <div className="flex items-center gap-2">
          <Button variant="primary" type="submit" disabled={busy}>Mark done</Button>
          <Button variant="ghost" onClick={close}>Cancel</Button>
        </div>
      </form>
    </Dialog>
  );
  return { node, complete: (t: TaskView) => { setD(doneOf()); setErr(""); setTask(t); } };
}
