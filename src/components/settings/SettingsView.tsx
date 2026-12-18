"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Toggle } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { toast } from "@/components/ui/Toast";
import { api, refresh, useMe } from "@/lib/client/api";
import { cn, uid } from "@/lib/client/util";
import { NO_PAY, type PayCfg } from "@/lib/hours";
import type { AccountView, Block, Me, Theme } from "@/lib/types";

const ERR: Record<string, string> = {
  denied: "Google sign-in was cancelled. Nothing was added.",
  account_in_use: "That Google account already belongs to another user here.",
  no_refresh: "Google did not grant offline access. Remove this app in your Google account permissions, then connect again.",
  oauth: "Connecting the account failed. Try again.",
};

const Card = ({ id, title, hint, children }: { id?: string; title: string; hint?: string; children: React.ReactNode }) => (
  <section id={id} aria-label={title} className="flex scroll-mt-8 flex-col gap-4 rounded-card bg-surface p-5 shadow-1">
    <header><h2 className="font-semibold">{title}</h2>{hint && <p className="mt-0.5 text-sm text-text-2">{hint}</p>}</header>
    {children}
  </section>
);

async function patchMe(body: unknown, ok = "Saved") {
  try { await api("/api/me", "PATCH", body); await refresh("/api/me"); toast(ok); } catch (e) { toast((e as Error).message); }
}

function applyTheme(t: Theme) {
  const root = document.documentElement;
  root.classList.add("theme-fade");
  root.dataset.theme = t;
  document.cookie = `theme=${t}; path=/; max-age=31536000; samesite=lax`;
  setTimeout(() => root.classList.remove("theme-fade"), 220);
}

export function SettingsView() {
  const router = useRouter();
  const { data: me } = useMe();
  const [err] = useState(() => { if (typeof window === "undefined") return ""; const e = new URLSearchParams(window.location.search).get("error"); return e ? (ERR[e] ?? ERR.oauth) : ""; });
  if (!me) return <p className="text-sm text-text-3">Loading settings</p>;
  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-5">
      <h1 className="text-2xl font-semibold">Settings</h1>
      {err && <p role="alert" className="rounded-control bg-accent-tint px-3 py-2 text-sm text-accent-text">{err}</p>}
      <Accounts me={me} />
      <Appearance me={me} />
      <WorkDefaults me={me} />
      <PayForm me={me} />
      <PlacesForm me={me} />
      <Card title="Your data"><div className="flex flex-wrap gap-2">
        {([["tasks", "csv"], ["tasks", "json"], ["work", "csv"], ["work", "json"]] as const).map(([k, f]) => <a key={k + f} href={`/api/export?kind=${k}&format=${f}${k === "work" ? `&month=${new Date().toISOString().slice(0, 7)}` : ""}`} className="press inline-flex h-9 items-center gap-2 rounded-control border border-edge px-4 text-sm font-medium hover:bg-hover"><Icon name="download" />{k === "tasks" ? "Tasks" : "Work, this month"} {f.toUpperCase()}</a>)}
      </div></Card>
      <Card title="Session"><div><Button onClick={async () => { await api("/api/auth/logout", "POST"); router.replace("/login"); router.refresh(); }}><Icon name="logout" />Sign out</Button></div></Card>
    </div>
  );
}

function Accounts({ me }: { me: Me }) {
  return (
    <Card title="Google accounts" hint="Events and tasks on a calendar are saved straight to that Google account. The primary account is the default when you create something.">
      <ul className="flex flex-col gap-3">{me.accounts.map((a) => <AccountRow key={a.id} a={a} primary={a.id === me.primaryAccountId} />)}</ul>
      <div><a href="/api/auth/google?mode=add" className="press inline-flex h-9 items-center gap-2 rounded-control border border-edge px-4 text-sm font-medium hover:bg-hover"><Icon name="plus" />Connect another account</a></div>
    </Card>
  );
}

function AccountRow({ a, primary }: { a: AccountView; primary: boolean }) {
  const [busy, setBusy] = useState(false);
  const act = async (fn: () => Promise<unknown>, ok: string) => { setBusy(true); try { await fn(); await refresh("/api/me"); toast(ok); } catch (e) { toast((e as Error).message); } finally { setBusy(false); } };
  return (
    <li className="flex flex-col gap-3 rounded-control bg-hover p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="size-3 rounded-full" style={{ background: `var(--acc-${a.color})` }} />
        <span className="font-medium">{a.email}</span>
        {primary && <span className="rounded-full bg-surface px-2 py-0.5 text-xs">Primary</span>}
        {a.needsReauth && <a href="/api/auth/google?mode=add" className="rounded-full bg-accent-tint px-2 py-0.5 text-xs text-accent-text">Reconnect needed</a>}
        <span className="ml-auto flex gap-1">
          {!primary && <Button variant="ghost" disabled={busy} onClick={() => act(() => api("/api/me", "PATCH", { primaryAccountId: a.id }), "Primary account set")}>Make primary</Button>}
          {!a.isDev && <Button variant="ghost" disabled={busy} onClick={() => act(() => api(`/api/accounts/${a.id}/sync`, "POST"), "Calendars synced")}>Sync</Button>}
          <Button variant="ghost" className="text-accent-text" disabled={busy || (primary && false)} onClick={() => window.confirm(`Disconnect ${a.email}? Its tasks stay, but their calendar links are removed here. Nothing is deleted in Google.`) && act(() => api(`/api/accounts/${a.id}`, "DELETE"), "Account disconnected")}>Disconnect</Button>
        </span>
      </div>
      <div className="flex items-center gap-1.5" role="radiogroup" aria-label={`Colour for ${a.email}`}>
        {[1, 2, 3, 4, 5, 6].map((c) => <button key={c} type="button" role="radio" aria-checked={a.color === c} aria-label={`Colour ${c}`} onClick={() => act(() => api(`/api/accounts/${a.id}`, "PATCH", { color: c }), "Colour changed")} className={cn("press size-6 rounded-full", a.color === c && "ring-2 ring-text ring-offset-2 ring-offset-hover")} style={{ background: `var(--acc-${c})` }} />)}
      </div>
      {a.calendars.length > 0 ? (
        <fieldset className="grid gap-1 sm:grid-cols-2"><legend className="mb-1 text-xs text-text-3">Calendars shown</legend>
          {a.calendars.map((c) => <label key={c.calId} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={c.selected} className="size-4 accent-[var(--accent)]" onChange={(e) => act(() => api(`/api/accounts/${a.id}`, "PATCH", { calendars: [{ calId: c.calId, selected: e.target.checked }] }), "Updated")} /><span className="truncate">{c.summary}</span>{c.accessRole === "reader" && <span className="text-xs text-text-3">read only</span>}</label>)}
        </fieldset>
      ) : <p className="text-xs text-text-3">{a.isDev ? "Local dev account. It has no Google calendars." : "No calendars yet. Press Sync."}</p>}
    </li>
  );
}

function Appearance({ me }: { me: Me }) {
  const [t, setT] = useState<Theme>(me.settings.theme ?? "system");
  return (
    <Card title="Appearance" hint="Light, dark, or follow your device.">
      <Segmented<Theme> label="Theme" value={t} onChange={(v) => { setT(v); applyTheme(v); void patchMe({ settings: { theme: v } }, "Theme saved"); }} options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }, { value: "system", label: "System" }]} />
    </Card>
  );
}

function BlockFields({ title, b, set }: { title: string; b: Block; set: (b: Block) => void }) {
  const f = (k: keyof Block, l: string) => <Field label={l}>{(id) => <Input id={id} type="time" value={b[k] ?? ""} onChange={(e) => set({ ...b, [k]: e.target.value || undefined })} />}</Field>;
  return <fieldset className="grid grid-cols-2 gap-3 sm:grid-cols-4"><legend className="col-span-full mb-1 text-sm font-medium">{title}</legend>{f("start", "Start")}{f("end", "End")}{f("breakStart", "Break start")}{f("breakEnd", "Break end")}</fieldset>;
}

function WorkDefaults({ me }: { me: Me }) {
  const s = me.settings;
  const [target, setTarget] = useState(String(s.targetDailyMin / 60));
  const [week, setWeek] = useState<"0" | "1">(String(s.weekStart) as "0" | "1");
  const [tz, setTz] = useState(s.timeZone);
  const [full, setFull] = useState<Block>(s.fullDay ?? {});
  const [half, setHalf] = useState<Block>(s.halfDay ?? {});
  const clean = (b: Block) => Object.fromEntries(Object.entries(b).filter(([, v]) => v));
  return (
    <Card title="Work defaults" hint="Filled in when you pick Full or Half on a day. Leave hours use the daily target.">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Daily target (hours)">{(id) => <Input id={id} type="number" min={0.5} max={24} step={0.25} value={target} onChange={(e) => setTarget(e.target.value)} />}</Field>
        <Field label="Week starts on">{(id) => <Select id={id} value={week} onChange={(e) => setWeek(e.target.value as "0" | "1")}><option value="1">Monday</option><option value="0">Sunday</option></Select>}</Field>
        <Field label="Time zone">{(id) => <Input id={id} value={tz} onChange={(e) => setTz(e.target.value)} />}</Field>
      </div>
      <BlockFields title="Full day" b={full} set={setFull} />
      <BlockFields title="Half day" b={half} set={setHalf} />
      <div><Button variant="primary" onClick={() => patchMe({ settings: { targetDailyMin: Math.round(Number(target) * 60), weekStart: Number(week), timeZone: tz, fullDay: clean(full), halfDay: clean(half) } }, "Work defaults saved")}>Save defaults</Button></div>
    </Card>
  );
}

const NUM: (keyof PayCfg)[] = ["fixedSalary", "fixedAllowance", "fixedOvertime", "fixedOvertimeHours", "overtime", "night", "unpaidDeduction"];
function PayForm({ me }: { me: Me }) {
  const init = { ...NO_PAY, ...me.settings.pay } as PayCfg;
  const [p, setP] = useState<Record<string, string>>(() => ({ ...Object.fromEntries(NUM.map((k) => [k, init[k] ? String(init[k]) : ""])), currency: init.currency, nightStart: init.nightStart, nightEnd: init.nightEnd }));
  const [cover, setCover] = useState(init.fixedCoversNight);
  const n = (k: string, l: string, hint?: string) => <Field label={l} hint={hint}>{(id) => <Input id={id} type="number" min={0} step="any" value={p[k]} onChange={(e) => setP({ ...p, [k]: e.target.value })} />}</Field>;
  const save = () => patchMe({ settings: { pay: { currency: p.currency.toUpperCase(), ...Object.fromEntries(NUM.map((k) => [k, Number(p[k]) || 0])), nightStart: p.nightStart, nightEnd: p.nightEnd, fixedCoversNight: cover } } }, "Salary saved");
  return (
    <Card id="pay" title="Pay" hint="Type in your own salary structure. Nothing is assumed. Pay is an estimate for your own tracking.">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Currency">{(id) => <Input id={id} maxLength={3} value={p.currency} onChange={(e) => setP({ ...p, currency: e.target.value.toUpperCase() })} />}</Field>
        {n("fixedSalary", "Fixed salary")}
        {n("fixedAllowance", "Fixed allowance", "Paid in full every month")}
        {n("fixedOvertime", "Fixed overtime amount", "Received even with no overtime")}
        {n("fixedOvertimeHours", "Fixed overtime hours", "What the amount above covers")}
        {n("overtime", "Overtime wage per hour", "Beyond the fixed hours, paid by the minute")}
        {n("night", "Late-night wage per hour")}
        {n("unpaidDeduction", "Deduction per unpaid leave hour", "0 means no deduction")}
        <Field label="Late-night starts">{(id) => <Input id={id} type="time" value={p.nightStart} onChange={(e) => setP({ ...p, nightStart: e.target.value })} />}</Field>
        <Field label="Late-night ends">{(id) => <Input id={id} type="time" value={p.nightEnd} onChange={(e) => setP({ ...p, nightEnd: e.target.value })} />}</Field>
      </div>
      <div className="flex items-center justify-between gap-3"><span className="text-sm">Late-night overtime counts toward the fixed hours</span><Toggle checked={cover} onChange={setCover} label="Late-night overtime counts toward the fixed hours" /></div>
      <div><Button variant="primary" onClick={save}>Save salary</Button></div>
    </Card>
  );
}

function PlacesForm({ me }: { me: Me }) {
  const [places, setPlaces] = useState((me.settings.places ?? []).map((x) => ({ ...x })));
  return (
    <Card title="Places" hint="Offices and locations you visit. Pick them on a day to fill in the travel expense.">
      {places.map((p, i) => (
        <div key={p.id} className="grid grid-cols-[1fr_8rem_auto] items-end gap-2">
          <Field label="Place">{(id) => <Input id={id} value={p.name} maxLength={100} onChange={(e) => setPlaces(places.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />}</Field>
          <Field label="Usual expense">{(id) => <Input id={id} type="number" min={0} step="any" value={p.expense || ""} onChange={(e) => setPlaces(places.map((x, j) => (j === i ? { ...x, expense: Math.max(0, Number(e.target.value) || 0) } : x)))} />}</Field>
          <button type="button" aria-label={`Remove ${p.name || "place"}`} className="press mb-1.5 p-1.5 text-text-3 hover:text-text" onClick={() => setPlaces(places.filter((_, j) => j !== i))}><Icon name="x" /></button>
        </div>
      ))}
      <div className="flex gap-2"><Button onClick={() => setPlaces([...places, { id: uid(), name: "", expense: 0 }])}><Icon name="plus" />Add place</Button><Button variant="primary" onClick={() => patchMe({ settings: { places: places.filter((x) => x.name.trim()).map((x) => ({ ...x, name: x.name.trim() })) } }, "Places saved")}>Save places</Button></div>
    </Card>
  );
}
