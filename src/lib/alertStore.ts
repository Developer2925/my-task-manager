import type { Types } from "mongoose";
import { Alert } from "./models";
import { needsZone, planAlerts, type AlertCfg } from "./alerts";
import { publishAlert } from "./qstash";

export const eventKey = (accountId: string, calendarId: string, eventId: string) => `${accountId}|${calendarId}|${eventId}`;

/** Alerts per event, for showing them in the edit dialog. */
export async function alertsByEvent(uid: Types.ObjectId, keys: string[]): Promise<Map<string, AlertCfg[]>> {
  const out = new Map<string, AlertCfg[]>();
  if (!keys.length) return out;
  const rows = await Alert.find({ userId: uid, eventKey: { $in: keys } }, "eventKey minutes channel").lean();
  for (const r of rows) out.set(r.eventKey, [...(out.get(r.eventKey) ?? []), { minutes: r.minutes, channel: r.channel }]);
  for (const list of out.values()) list.sort((a, b) => a.minutes - b.minutes || a.channel.localeCompare(b.channel));
  return out;
}

/** Make the stored alerts match `wanted` (undefined keeps the saved choice and only re-times it, as when the event moves). */
export async function syncAlerts(
  uid: Types.ObjectId,
  accountId: Types.ObjectId,
  calendarId: string,
  ev: { id: string; title: string; start: string; allDay: boolean },
  wanted: AlertCfg[] | undefined,
  getZone: () => Promise<string>,
): Promise<void> {
  const key = eventKey(String(accountId), calendarId, ev.id);
  const existing = await Alert.find({ userId: uid, eventKey: key }).lean();
  const target = wanted ?? existing.map(({ minutes, channel }) => ({ minutes, channel }));
  if (!target.length && !existing.length) return;
  const tz = needsZone(ev.start, ev.allDay) ? await getZone() : "UTC";
  const plan = planAlerts(existing, target, ev, tz, new Date());
  if (plan.remove.length) await Alert.deleteMany({ userId: uid, eventKey: key, $or: plan.remove.map((r) => ({ minutes: r.minutes, channel: r.channel })) });
  for (const w of plan.write) {
    await Alert.updateOne(
      { userId: uid, eventKey: key, minutes: w.minutes, channel: w.channel },
      { $set: { accountId, eventTitle: w.eventTitle, eventStart: w.eventStart, allDay: w.allDay, fireAt: w.fireAt, sentAt: w.sentAt, purgeAt: w.purgeAt, ...(w.sentAt === null ? { attempts: 0 } : {}) } },
      { upsert: true },
    );
  }
  // Ask QStash to fire each pending alert at its exact second. The cron still catches any that this misses.
  const now = new Date();
  const pending = await Alert.find({ userId: uid, eventKey: key, sentAt: null, fireAt: { $gt: now } }, "fireAt").lean();
  await Promise.all(pending.map((p) => publishAlert(String(p._id), p.fireAt, now)));
}

export const clearAlerts = (uid: Types.ObjectId, key: string) => Alert.deleteMany({ userId: uid, eventKey: key });
