import { CHANNELS, MAX_ALERTS, MAX_MIN, PRESETS, dedupe, splitMinutes, toMinutes, type AlertCfg, type Channel, type Unit } from "./alerts";

/** One custom alert row as typed: the counter is text so an empty box is possible while editing. */
export interface CustomRow { key: string; n: string; unit: Unit; channel: Channel }
export interface AlertForm { on: boolean; presets: number[]; via: Channel[]; custom: CustomRow[] }

export const OFF: AlertForm = { on: false, presets: [], via: ["app"], custom: [] };
/** What turning the switch on starts with. */
export const DEFAULT_ON: AlertForm = { on: true, presets: [10], via: ["app"], custom: [] };

let seq = 0;
export const newRow = (): CustomRow => ({ key: `r${++seq}`, n: "30", unit: "minutes", channel: "app" });

/** Stored alerts -> form. Presets that do not share one channel choice are shown as custom rows so nothing is lost. */
export function fromAlerts(list: AlertCfg[] | undefined): AlertForm {
  if (!list?.length) return OFF;
  const presetSet = new Set<number>(PRESETS);
  const by = new Map<number, Set<Channel>>();
  for (const a of list) if (presetSet.has(a.minutes)) by.set(a.minutes, (by.get(a.minutes) ?? new Set()).add(a.channel));
  const sig = (s: Set<Channel>) => CHANNELS.filter((c) => s.has(c)).join();
  const sigs = new Set([...by.values()].map(sig));
  const shared = sigs.size === 1;
  const via = shared ? CHANNELS.filter((c) => [...by.values()][0].has(c)) : [];
  const custom: CustomRow[] = [];
  for (const a of list) {
    if (shared && presetSet.has(a.minutes)) continue;
    const { n, unit } = a.minutes === 0 ? { n: 1, unit: "minutes" as Unit } : splitMinutes(a.minutes);
    custom.push({ key: `r${++seq}`, n: String(n), unit, channel: a.channel });
  }
  return { on: true, presets: shared ? [...by.keys()].sort((a, b) => a - b) : [], via: via.length ? via : ["app"], custom };
}

/** Form -> alerts to send. `[]` means off. Returns the first problem as text instead of guessing. */
export function toAlerts(f: AlertForm): { alerts: AlertCfg[]; error?: string } {
  if (!f.on) return { alerts: [] };
  const out: AlertCfg[] = [];
  if (f.presets.length && !f.via.length) return { alerts: [], error: "Pick how to be notified: in the app, by email, or both." };
  for (const m of f.presets) for (const c of f.via) out.push({ minutes: m, channel: c });
  for (const r of f.custom) {
    const n = Number(r.n);
    if (!Number.isInteger(n) || n < 1) return { alerts: [], error: "A custom alert needs a whole number of 1 or more." };
    const minutes = toMinutes(n, r.unit);
    if (minutes > MAX_MIN) return { alerts: [], error: "A custom alert can be at most 52 weeks before." };
    out.push({ minutes, channel: r.channel });
  }
  const alerts = dedupe(out);
  if (!alerts.length) return { alerts: [], error: "Pick at least one alert, or turn alerts off." };
  if (alerts.length > MAX_ALERTS) return { alerts: [], error: `At most ${MAX_ALERTS} alerts per event.` };
  return { alerts };
}
