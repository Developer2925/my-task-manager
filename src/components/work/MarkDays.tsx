"use client";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Segmented } from "@/components/ui/Segmented";
import { toast } from "@/components/ui/Toast";
import { api, refresh } from "@/lib/client/api";
import { cn } from "@/lib/client/util";
import { daysInMonth } from "@/lib/dates";
import type { Me, WorkDayView } from "@/lib/types";

type Mark = "office" | "paid" | "off" | "clear";
const MARKS: { value: Mark; label: string }[] = [
  { value: "office", label: "Office day" },
  { value: "paid", label: "Paid leave" },
  { value: "off", label: "Off day" },
  { value: "clear", label: "Clear" },
];
const HINT: Record<Mark, string> = {
  office: "Full day at the office, with your usual hours and round-trip fare.",
  paid: "Whole day of paid leave.",
  off: "Day off. No work, no leave.",
  clear: "Remove the entry, so the day is unmarked again. Notes on it are removed too.",
};

export function MarkDays({ open, onClose, month, byDate, settings }: { open: boolean; onClose: () => void; month: string; byDate: Map<string, WorkDayView>; settings: Me["settings"] }) {
  const [mark, setMark] = useState<Mark>("office");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const len = daysInMonth(month);
  const dates = useMemo(() => Array.from({ length: len }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`), [month, len]);
  const dow = (d: string) => new Date(`${d}T00:00`).getDay();
  const lead = (dow(dates[0]) - settings.weekStart + 7) % 7;
  const heads = settings.weekStart === 1 ? ["M", "T", "W", "T", "F", "S", "S"] : ["S", "M", "T", "W", "T", "F", "S"];
  const toggle = (d: string) => setPicked((p) => { const n = new Set(p); if (n.has(d)) n.delete(d); else n.add(d); return n; });
  const choose = (f: (d: string) => boolean) => setPicked(new Set(dates.filter(f)));
  const replaced = [...picked].filter((d) => byDate.has(d)).length;
  const label = new Date(`${month}-01T00:00`).toLocaleDateString("en", { month: "long", year: "numeric" });

  async function apply() {
    const f = settings.fullDay ?? {};
    const body = (): Record<string, unknown> => {
      if (mark === "clear") return {};
      const base = { visits: [], leaveType: null, start: null, end: null, breakStart: null, breakEnd: null, note: "" };
      if (mark === "office") return { ...base, kind: "full", atOffice: true, commute: (settings.commuteFare ?? 210) * 2, start: f.start ?? null, end: f.end ?? null, breakStart: f.breakStart ?? null, breakEnd: f.breakEnd ?? null };
      if (mark === "paid") return { ...base, kind: "leave", leaveType: "official", atOffice: false, commute: 0 };
      return { ...base, kind: "off", atOffice: false, commute: 0 };
    };
    setBusy(true);
    try {
      // A replaced day would lose its note, so carry it over.
      await Promise.all([...picked].map((d) => (mark === "clear" ? api(`/api/work/${d}`, "DELETE") : api(`/api/work/${d}`, "PUT", { ...body(), note: byDate.get(d)?.note ?? "" }))));
      await refresh("/api/work");
      toast(`${picked.size} ${picked.size === 1 ? "day" : "days"} ${mark === "clear" ? "cleared" : "marked"}`);
      setPicked(new Set());
      onClose();
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={() => !busy && onClose()} title="Mark days">
      <div className="flex flex-col gap-4">
        <Segmented<Mark> label="Mark as" value={mark} onChange={setMark} options={MARKS} />
        <p className="text-xs text-text-3">{HINT[mark]}</p>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold">{label}</span>
          <span className="flex gap-1 text-xs">
            <Button variant="ghost" className="h-7 px-2" onClick={() => choose((d) => ![0, 6].includes(dow(d)))}>Weekdays</Button>
            <Button variant="ghost" className="h-7 px-2" onClick={() => choose((d) => [0, 6].includes(dow(d)))}>Weekends</Button>
            <Button variant="ghost" className="h-7 px-2" onClick={() => setPicked(new Set())}>Clear</Button>
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1" role="group" aria-label="Days of the month">
          {heads.map((h, i) => <span key={i} className="pb-1 text-center text-xs text-text-3">{h}</span>)}
          {Array.from({ length: lead }, (_, i) => <span key={`s${i}`} />)}
          {dates.map((d) => {
            const on = picked.has(d);
            return (
              <button key={d} type="button" aria-pressed={on} onClick={() => toggle(d)} className={cn("press relative flex h-10 items-center justify-center rounded-control text-sm tabular-nums", on ? "bg-ink font-medium text-on-ink" : "bg-hover hover:bg-edge")}>
                {Number(d.slice(8))}
                {byDate.has(d) && <span className={cn("absolute bottom-1 size-1 rounded-full", on ? "bg-on-ink" : "bg-text-3")} aria-hidden />}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-text-3">{picked.size ? `${picked.size} selected${replaced ? `, ${replaced} with an entry already (dot) will be ${mark === "clear" ? "cleared" : "replaced"}` : ""}.` : "Tap days to select them. A dot marks a day that already has an entry."}</p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="primary" onClick={apply} disabled={busy || !picked.size}>{busy ? "Saving" : picked.size ? `${mark === "clear" ? "Clear" : "Mark"} ${picked.size} ${picked.size === 1 ? "day" : "days"}` : mark === "clear" ? "Clear days" : "Mark days"}</Button>
        </div>
      </div>
    </Dialog>
  );
}
