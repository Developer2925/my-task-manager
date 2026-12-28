"use client";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Icon } from "@/components/ui/Icon";
import { Input, Toggle } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { cn } from "@/lib/client/util";
import { DEFAULT_ON, newRow, OFF, type AlertForm, type CustomRow } from "@/lib/alertForm";
import { MAX_ALERTS, PRESETS, UNITS, label, type Channel, type Unit } from "@/lib/alerts";

const CHANNEL_OPTIONS: { value: Channel; label: string }[] = [{ value: "app", label: "In app" }, { value: "email", label: "Email" }];
const UNIT_OPTIONS = UNITS.map((u) => ({ value: u, label: u }));
const chip = (on: boolean) => cn("press flex h-9 items-center justify-center rounded-control border px-3 text-sm pointer-coarse:h-11", on ? "border-text bg-hover font-medium" : "border-edge bg-surface hover:bg-hover");

export function AlertSection({ value: a, onChange, email }: { value: AlertForm; onChange: (v: AlertForm) => void; email?: string }) {
  const togglePreset = (m: number) => onChange({ ...a, presets: a.presets.includes(m) ? a.presets.filter((x) => x !== m) : [...a.presets, m].sort((x, y) => x - y) });
  const toggleVia = (c: Channel) => onChange({ ...a, via: a.via.includes(c) ? a.via.filter((x) => x !== c) : [...a.via, c] });
  const setRow = (key: string, patch: Partial<CustomRow>) => onChange({ ...a, custom: a.custom.map((r) => (r.key === key ? { ...r, ...patch } : r)) });
  const full = a.presets.length * a.via.length + a.custom.length >= MAX_ALERTS;
  const uses = a.custom.some((r) => r.channel === "email") || (a.presets.length > 0 && a.via.includes("email"));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Toggle checked={a.on} onChange={(v) => onChange(v ? DEFAULT_ON : OFF)} label="Alerts" />
        <span className="text-sm">Alert</span>
        {!a.on && <span className="text-xs text-text-3">Off. Turn on to be reminded before it starts.</span>}
      </div>
      {a.on && (
        <>
          <div role="group" aria-label="Alert times" className="grid grid-cols-2 gap-2">
            {PRESETS.map((m) => <button key={m} type="button" aria-pressed={a.presets.includes(m)} onClick={() => togglePreset(m)} className={chip(a.presets.includes(m))}>{label(m)}</button>)}
          </div>
          {a.presets.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-medium text-text-2">Notify me by</p>
              <div role="group" aria-label="Notify me by" className="grid grid-cols-2 gap-2">
                {CHANNEL_OPTIONS.map((o) => <button key={o.value} type="button" aria-pressed={a.via.includes(o.value)} onClick={() => toggleVia(o.value)} className={chip(a.via.includes(o.value))}>{o.label}</button>)}
              </div>
            </div>
          )}
          {a.custom.length > 0 && (
            <ul className="flex flex-col gap-2" aria-label="Custom alerts">
              {a.custom.map((r) => (
                <li key={r.key} className="flex flex-wrap items-center gap-2">
                  <div className="w-16"><Input aria-label="Alert counter" inputMode="numeric" value={r.n} onChange={(e) => setRow(r.key, { n: e.target.value.replace(/\D/g, "").slice(0, 4) })} className="text-center" /></div>
                  <div className="min-w-0 flex-1 sm:w-28 sm:flex-none"><Dropdown<Unit> label="Alert unit" value={r.unit} onChange={(v) => setRow(r.key, { unit: v })} options={UNIT_OPTIONS} /></div>
                  <span className="shrink-0 text-sm text-text-2">before</span>
                  <Segmented<Channel> label="Alert type" className="order-2 w-full sm:order-none sm:ml-auto sm:w-auto" value={r.channel} onChange={(v) => setRow(r.key, { channel: v })} options={CHANNEL_OPTIONS} />
                  <button type="button" aria-label="Remove alert" onClick={() => onChange({ ...a, custom: a.custom.filter((x) => x.key !== r.key) })} className="press order-1 flex size-9 shrink-0 items-center justify-center rounded-control text-text-2 hover:bg-hover sm:order-none pointer-coarse:size-11"><Icon name="x" /></button>
                </li>
              ))}
            </ul>
          )}
          <div><Button variant="ghost" disabled={full} onClick={() => onChange({ ...a, custom: [...a.custom, newRow()] })}><Icon name="plus" />Add custom alert</Button></div>
          {uses && <p className="text-xs text-text-3">Email goes to {email ?? "the Google account this event is on"}. In-app alerts show in Notifications and as a push if you turned it on in Settings.</p>}
        </>
      )}
    </div>
  );
}
