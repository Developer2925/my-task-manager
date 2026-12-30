"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "./Card";
import { UpdateCard } from "./UpdateCard";
import { SettingsSkeleton } from "@/components/skeleton/SettingsSkeleton";
import { SignOut } from "@/components/shell/SignOut";
import { TimePicker } from "@/components/ui/TimePicker";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input, Toggle } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Menu } from "@/components/ui/Menu";
import { toast } from "@/components/ui/Toast";
import { api, refresh, useMe } from "@/lib/client/api";
import { usePush, type PushState } from "@/lib/client/push";
import { cn, deviceTz, uid } from "@/lib/client/util";
import { NO_PAY, type PayCfg } from "@/lib/hours";
import type { AccountView, Block, Me, Theme } from "@/lib/types";
import { syncBars } from "@/components/fx/ThemeBars";

const ERR: Record<string, string> = {
  denied: "Google sign-in was cancelled. Nothing was added.",
  account_in_use: "That Google account already belongs to another user here.",
  no_refresh: "Google did not grant offline access. Remove this app in your Google account permissions, then connect again.",
  oauth: "Connecting the account failed. Try again.",
  oauth_db: "The database could not be reached. Check MONGODB_URI and the database network access.",
  oauth_config: "A server setting is missing. Check the environment variables on the server.",
  oauth_google: "Google rejected the request. Check the client ID, secret and redirect URI in Google Cloud.",
};

async function patchMe(body: unknown, ok = "Saved") {
  try { await api("/api/me", "PATCH", body); await refresh("/api/me"); toast(ok); } catch (e) { toast((e as Error).message); }
}

function applyTheme(t: Theme) {
  const root = document.documentElement;
  root.classList.add("theme-fade");
  root.dataset.theme = t;
  document.cookie = `theme=${t}; path=/; max-age=31536000; samesite=lax`;
  syncBars();
  setTimeout(() => root.classList.remove("theme-fade"), 220);
}

export type SettingsTab = "app" | "work";

const TABS: { tab: SettingsTab; href: string; label: string }[] = [{ tab: "app", href: "/settings", label: "App" }, { tab: "work", href: "/settings/work", label: "Work sheet" }];

/** Two screens under one nav item: the app itself, and the work sheet. Real links, so each has its own address. */
export function SettingsView({ tab }: { tab: SettingsTab }) {
  const { data: me } = useMe();
  const [err] = useState(() => { if (typeof window === "undefined") return ""; const e = new URLSearchParams(window.location.search).get("error"); return e ? (ERR[e] ?? ERR.oauth) : ""; });
  if (!me) return <SettingsSkeleton />;
  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-4 lg:h-[calc(100dvh-48px)]">
      <header className="page-head flex items-center justify-between gap-3"><h1 className="text-2xl leading-[30px] font-semibold">Settings</h1><div className="md:hidden"><SignOut /></div></header>
      <nav aria-label="Settings sections" className="flex gap-0.5 rounded-control bg-hover p-1 md:w-60">
        {TABS.map((t) => <Link key={t.tab} href={t.href} aria-current={t.tab === tab ? "page" : undefined} className={cn("press flex h-7 flex-1 items-center justify-center rounded-md px-3 text-sm whitespace-nowrap pointer-coarse:h-9", t.tab === tab ? "bg-surface font-medium shadow-1" : "text-text-2 hover:text-text")}>{t.label}</Link>)}
      </nav>
      {err && <p role="alert" className="rounded-control bg-accent-tint px-3 py-2 text-sm text-accent-text">{err}</p>}
      <div className="grid items-start gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[minmax(0,1fr)] lg:items-stretch">
        <div className="no-native-scroll -m-2 flex min-w-0 flex-col gap-4 p-2 lg:h-full lg:overflow-y-auto lg:[&>*]:shrink-0">
          {tab === "app" ? <><Accounts me={me} /><UpdateCard /></> : <><PayForm me={me} /><PlacesForm me={me} /></>}
        </div>
        <div className="no-native-scroll -m-2 flex min-w-0 flex-col gap-4 p-2 lg:h-full lg:overflow-y-auto lg:[&>*]:shrink-0">
          {tab === "app" ? <><Appearance me={me} /><PushCard /><DataCard /></> : <WorkDefaults me={me} />}
        </div>
      </div>
    </div>
  );
}

function DataCard() {
  const exp = (k: string, f: string, month?: boolean) => <a key={k + f} href={`/api/export?kind=${k}&format=${f}${month ? `&month=${new Date().toISOString().slice(0, 7)}` : ""}`} className="press inline-flex h-9 items-center rounded-control border border-edge bg-surface px-4 text-sm font-medium whitespace-nowrap hover:bg-hover">Export {f.toUpperCase()}</a>;
  return (
    <Card title="Your data">
      {([["tasks", "Tasks", false], ["work", "Work, this month", true]] as const).map(([k, l, mo]) => <div key={k} className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm">{l}</span><span className="flex gap-2">{exp(k, "csv", mo)}{exp(k, "json", mo)}</span></div>)}
    </Card>
  );
}

function Accounts({ me }: { me: Me }) {
  return (
    <Card flush title="Google accounts" hint="New tasks and events go to the primary account unless you pick another." action={<a href="/api/auth/google?mode=add" className="press inline-flex h-9 shrink-0 items-center rounded-control bg-ink px-4 text-sm font-medium text-on-ink hover:opacity-90">Connect account</a>}>
      <ul className="divide-y divide-hairline border-t border-hairline">{me.accounts.map((a) => <AccountRow key={a.id} a={a} primary={a.id === me.primaryAccountId} />)}</ul>
    </Card>
  );
}

const initials = (n: string, e: string) => (n.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("") || e[0]).toUpperCase();

function AccountRow({ a, primary }: { a: AccountView; primary: boolean }) {
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const act = async (fn: () => Promise<unknown>, ok: string) => { setBusy(true); try { await fn(); await refresh("/api/me"); toast(ok); } catch (e) { toast((e as Error).message); } finally { setBusy(false); } };
  return (
    <li className="flex flex-col gap-3 px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-medium" style={{ background: `var(--acc-${a.color}t)`, color: `var(--acc-${a.color})` }}>{initials(a.name, a.email)}</span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-sm leading-[21px] font-medium"><span className="truncate">{a.name || a.email}</span>{primary && <span className="rounded-full bg-accent-tint px-2 py-0.5 text-xs leading-4 text-accent-text">Primary</span>}</p>
          <p className="truncate text-xs leading-4 text-text-2">{a.email} · {a.calendars.length} {a.calendars.length === 1 ? "calendar" : "calendars"}{a.needsReauth && <span className="text-accent-text"> · Needs reconnect</span>}</p>
        </div>
        {a.needsReauth && <a href="/api/auth/google?mode=add" className="press inline-flex h-9 items-center rounded-control border border-edge bg-surface px-4 text-sm font-medium hover:bg-hover">Reconnect</a>}
        <Menu label={`Actions for ${a.email}`} className="-mr-2" items={[
          ...(!primary ? [{ label: "Set as primary", disabled: busy, onClick: () => act(() => api("/api/me", "PATCH", { primaryAccountId: a.id }), "Primary account set") }] : []),
          ...(!a.isDev ? [{ label: "Sync calendars", disabled: busy, onClick: () => act(() => api(`/api/accounts/${a.id}/sync`, "POST"), "Calendars synced") }] : []),
          { label: more ? "Close editor" : "Edit", onClick: () => setMore((v) => !v) },
          { label: "Disconnect", danger: true, disabled: busy, onClick: () => window.confirm(`Disconnect ${a.email}? Its tasks stay, but their calendar links are removed here. Nothing is deleted in Google.`) && act(() => api(`/api/accounts/${a.id}`, "DELETE"), "Account disconnected") },
        ]} />
      </div>
      {more && (
        <div className="flex flex-col gap-3 rounded-control bg-hover p-3">
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label={`Colour for ${a.email}`}>
            {[1, 2, 3, 4, 5, 6].map((c) => <button key={c} type="button" role="radio" aria-checked={a.color === c} aria-label={`Colour ${c}`} onClick={() => act(() => api(`/api/accounts/${a.id}`, "PATCH", { color: c }), "Colour changed")} className={cn("press size-6 rounded-full", a.color === c && "ring-2 ring-text ring-offset-2 ring-offset-hover")} style={{ background: `var(--acc-${c})` }} />)}
          </div>
          {a.calendars.length > 0 ? (
            <fieldset className="grid gap-1 sm:grid-cols-2"><legend className="mb-1 text-xs text-text-3">Calendars shown</legend>
              {a.calendars.map((c) => <label key={c.calId} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={c.selected} className="size-4 accent-[var(--accent)]" onChange={(e) => act(() => api(`/api/accounts/${a.id}`, "PATCH", { calendars: [{ calId: c.calId, selected: e.target.checked }] }), "Updated")} /><span className="truncate">{c.summary}</span>{c.accessRole === "reader" && <span className="text-xs text-text-3">read only</span>}</label>)}
            </fieldset>
          ) : <p className="text-xs text-text-3">{a.isDev ? "Local dev account. It has no Google calendars." : "No calendars yet. Press Sync."}</p>}
        </div>
      )}
    </li>
  );
}

const THEMES: { value: Theme; label: string; a: string; b: string }[] = [
  { value: "light", label: "Light", a: "#fbfaf9", b: "#fbfaf9" },
  { value: "dark", label: "Dark", a: "#1d1a16", b: "#1d1a16" },
  { value: "system", label: "System", a: "#fbfaf9", b: "#1d1a16" },
];
function Appearance({ me }: { me: Me }) {
  const [t, setT] = useState<Theme>(me.settings.theme ?? "system");
  return (
    <Card title="Appearance" hint="Light, dark, or follow your device. Saved to your account.">
      <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-2">
        {THEMES.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={t === o.value} onClick={() => { setT(o.value); applyTheme(o.value); void patchMe({ settings: { theme: o.value } }, "Theme saved"); }} className={cn("press flex flex-col gap-3 rounded-card p-3 text-left text-sm", t === o.value ? "bg-accent-tint font-medium" : "bg-hover text-text-2")}>
            <span aria-hidden className="relative flex h-12 overflow-hidden rounded-control" style={{ background: `linear-gradient(90deg, ${o.a} 50%, ${o.b} 50%)` }}>
              <span className="absolute top-3 left-3 h-1 w-5 rounded-full" style={{ background: o.a === "#fbfaf9" ? "#1d1a16" : "#fbfaf9" }} />
              {o.value === "system" && <span className="absolute top-3 right-3 h-1 w-5 rounded-full bg-[#fbfaf9]" />}
            </span>
            {o.label}
          </button>
        ))}
      </div>
    </Card>
  );
}

const PUSH_NOTE: Record<PushState, string> = {
  loading: "Checking this device.",
  unsupported: "This browser cannot receive push. On iPhone, add the app to your Home Screen first (iOS 16.4 or later).",
  unconfigured: "Push is not set up on the server yet.",
  denied: "Notifications are blocked for this site. Allow them in the browser or phone settings, then come back.",
  off: "Get in-app alerts on this device even when the app is closed.",
  on: "This device gets in-app alerts when the app is closed.",
};

function PushCard() {
  const { state, enable, disable } = usePush();
  const [busy, setBusy] = useState(false);
  const flip = async (v: boolean) => {
    setBusy(true);
    try { await (v ? enable() : disable()); toast(v ? "Push turned on" : "Push turned off"); } catch (e) { toast((e as Error).message); } finally { setBusy(false); }
  };
  const usable = state === "on" || state === "off";
  return (
    <Card title="Push notifications" hint={PUSH_NOTE[state]}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm">This device</span>
        <span className={busy || !usable ? "pointer-events-none opacity-50" : ""}><Toggle checked={state === "on"} onChange={(v) => void flip(v)} label="Push notifications on this device" /></span>
      </div>
    </Card>
  );
}

function BlockFields({ title, b, set, breaks = true }: { title: string; b: Block; set: (b: Block) => void; breaks?: boolean }) {
  const f = (k: keyof Block, l: string) => <Field label={l}>{(id) => <TimePicker id={id} value={b[k] ?? ""} onChange={(v) => set({ ...b, [k]: v || undefined })} />}</Field>;
  return <>{f("start", `${title} start`)}{f("end", `${title} end`)}{breaks && <>{f("breakStart", "Break start")}{f("breakEnd", "Break end")}</>}</>;
}

function WorkDefaults({ me }: { me: Me }) {
  const s = me.settings;
  const [target, setTarget] = useState(String(s.targetDailyMin / 60));
  const [week, setWeek] = useState<"0" | "1">(String(s.weekStart) as "0" | "1");
  const [tz, setTz] = useState(s.timeZone);
  const [full, setFull] = useState<Block>(s.fullDay ?? {});
  const [half, setHalf] = useState<Block>(s.halfDay ?? {});
  const zones = useMemo(() => { const all = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : []; return all.includes(tz) || !tz ? all : [tz, ...all]; }, [tz]);
  const clean = (b: Block) => Object.fromEntries(Object.entries(b).filter(([, v]) => v));
  return (
    <Card title="Work sheet defaults">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Target per day, hours">{(id) => <Input id={id} type="number" min={0.5} max={24} step={0.25} value={target} onChange={(e) => setTarget(e.target.value)} />}</Field>
        <Field label="Week starts">{(id) => <Dropdown<"0" | "1"> id={id} value={week} onChange={setWeek} options={[{ value: "1", label: "Monday" }, { value: "0", label: "Sunday" }]} />}</Field>
        <BlockFields title="Full day" b={full} set={setFull} />
        <BlockFields title="Half day" b={half} set={setHalf} breaks={false} />
        <Field label="Time zone" hint="Used for today, clock in and out, and events you create." className="col-span-2">{(id) => <Dropdown id={id} value={tz} onChange={setTz} options={[{ value: "", label: `Automatic (${deviceTz()})` }, ...zones.map((z) => ({ value: z, label: z.replace(/_/g, " ") }))]} />}</Field>
      </div>
      <div><Button variant="primary" onClick={() => patchMe({ settings: { targetDailyMin: Math.round(Number(target) * 60), weekStart: Number(week), timeZone: tz, fullDay: clean(full), halfDay: clean(half) } }, "Work defaults saved")}>Save defaults</Button></div>
    </Card>
  );
}

const NUM: (keyof PayCfg)[] = ["fixedSalary", "fixedAllowance", "fixedOvertime", "fixedOvertimeHours", "overtime", "night", "unpaidDeduction", "healthRate", "pensionRate", "employmentRate", "residentTax", "dependents", "insuredBase"];
function PayForm({ me }: { me: Me }) {
  const init = { ...NO_PAY, ...me.settings.pay } as PayCfg;
  const [p, setP] = useState<Record<string, string>>(() => ({ ...Object.fromEntries(NUM.map((k) => [k, init[k] ? String(init[k]) : ""])), currency: init.currency, nightStart: init.nightStart, nightEnd: init.nightEnd }));
  const [cover, setCover] = useState(init.fixedCoversNight);
  const n = (k: string, l: string, hint?: string) => <Field label={l} hint={hint}>{(id) => <Input id={id} type="number" min={0} step="any" value={p[k]} onChange={(e) => setP({ ...p, [k]: e.target.value })} />}</Field>;
  const save = () => patchMe({ settings: { pay: { currency: p.currency.toUpperCase(), ...Object.fromEntries(NUM.map((k) => [k, k === "dependents" ? Math.round(Number(p[k]) || 0) : Number(p[k]) || 0])), nightStart: p.nightStart, nightEnd: p.nightEnd, fixedCoversNight: cover } } }, "Salary saved");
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
        <Field label="Late-night starts">{(id) => <TimePicker id={id} value={p.nightStart} onChange={(v) => setP({ ...p, nightStart: v })} />}</Field>
        <Field label="Late-night ends">{(id) => <TimePicker id={id} value={p.nightEnd} onChange={(v) => setP({ ...p, nightEnd: v })} />}</Field>
      </div>
      <div className="flex items-center justify-between gap-3"><span className="text-sm">Late-night overtime counts toward the fixed hours</span><Toggle checked={cover} onChange={setCover} label="Late-night overtime counts toward the fixed hours" /></div>
      <h3 className="pt-2 text-sm font-medium">Estimated deductions</h3>
      <p className="-mt-2 text-xs text-text-3">Shown under your pay as an approximate take-home. Employee share, as a percent of pay. Travel expenses from the work sheet are added tax-free. Insurance follows the standard monthly remuneration, which is fixed for months at a time. Check each line against your payslip. Japan only (JPY).</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {n("insuredBase", "Standard monthly remuneration", "On your insurance notice. 0 follows your pay")}
        {n("healthRate", "Health insurance, %", "Your payslip amount divided by the line above")}
        {n("pensionRate", "Pension, %", "9.15 for most employees")}
        {n("employmentRate", "Employment insurance, %", "Of all pay, travel expenses included")}
        {n("residentTax", "Resident tax per month", "From the notice, 0 if none yet")}
        {n("dependents", "Dependents", "Counted for income tax")}
      </div>
      <div><Button variant="primary" onClick={save}>Save salary</Button></div>
    </Card>
  );
}

function PlacesForm({ me }: { me: Me }) {
  const [places, setPlaces] = useState((me.settings.places ?? []).map((x) => ({ ...x })));
  const [fare, setFare] = useState(me.settings.commuteFare ?? 210);
  return (
    <Card title="Travel" hint="Commute to your regular office, and other offices you visit. Both fill in the travel expense on a day.">
      <div className="grid grid-cols-[8rem_1fr] items-end gap-3">
        <Field label="Commute fare, one way">{(id) => <Input id={id} type="number" min={0} step="any" value={fare || ""} onChange={(e) => setFare(Math.max(0, Number(e.target.value) || 0))} />}</Field>
        <p className="pb-2 text-xs text-text-3">An office day gets twice this ({fare * 2} {me.settings.pay?.currency ?? "JPY"}). You can change it on any day.</p>
      </div>
      <h3 className="pt-2 text-sm font-medium">Other offices</h3>
      {places.map((p, i) => (
        <div key={p.id} className="grid grid-cols-[1fr_8rem_auto] items-end gap-2">
          <Field label="Place">{(id) => <Input id={id} value={p.name} maxLength={100} onChange={(e) => setPlaces(places.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />}</Field>
          <Field label="Usual expense">{(id) => <Input id={id} type="number" min={0} step="any" value={p.expense || ""} onChange={(e) => setPlaces(places.map((x, j) => (j === i ? { ...x, expense: Math.max(0, Number(e.target.value) || 0) } : x)))} />}</Field>
          <button type="button" aria-label={`Remove ${p.name || "place"}`} className="press mb-1.5 p-1.5 text-text-3 hover:text-text" onClick={() => setPlaces(places.filter((_, j) => j !== i))}><Icon name="x" /></button>
        </div>
      ))}
      <div className="flex gap-2"><Button onClick={() => setPlaces([...places, { id: uid(), name: "", expense: 0 }])}><Icon name="plus" />Add place</Button><Button variant="primary" onClick={() => patchMe({ settings: { commuteFare: fare, places: places.filter((x) => x.name.trim()).map((x) => ({ ...x, name: x.name.trim() })) } }, "Travel saved")}>Save travel</Button></div>
    </Card>
  );
}
