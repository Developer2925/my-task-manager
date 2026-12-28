import { Account, Alert, Notification, PushSub } from "./models";
import { notificationText } from "./alerts";
import { sendMail } from "./mail";
import { pushOn, sendPush } from "./push";
import type { Types } from "mongoose";

const BATCH = 25; // one run must finish inside a serverless time limit
const LATE_MS = 60 * 60_000; // an alert more than an hour late is dropped, not delivered after the fact
const MAX_TRIES = 3;

async function pushToUser(uid: Types.ObjectId, text: { title: string; body: string }) {
  if (!pushOn()) return;
  const subs = await PushSub.find({ userId: uid });
  await Promise.all(
    subs.map(async (s) => {
      try {
        const r = await sendPush({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, { ...text, url: "/notifications" });
        if (r === "gone") await PushSub.deleteOne({ _id: s._id });
      } catch (e) {
        console.error("push failed", (e as Error).message);
      }
    }),
  );
}

type DueAlert = Awaited<ReturnType<typeof dueAlerts>>[number];
const dueAlerts = (now: Date, extra: object = {}, limit = BATCH) => Alert.find({ sentAt: null, fireAt: { $lte: now }, ...extra }).sort({ fireAt: 1 }).limit(limit).lean();

/** Claim one alert and send it. The claim makes a second run (cron and QStash overlapping, or a retry) a no-op. */
async function deliverOne(a: DueAlert, now: Date, res: { sent: number; dropped: number; failed: number }) {
  const claimed = await Alert.findOneAndUpdate({ _id: a._id, sentAt: null }, { $set: { sentAt: now }, $inc: { attempts: 1 } });
  if (!claimed) return;
  if (now.getTime() - a.fireAt.getTime() > LATE_MS) return void res.dropped++;
  const text = notificationText(a.eventTitle, a.eventStart, a.allDay, a.minutes);
  try {
    if (a.channel === "app") {
      await Notification.create({ userId: a.userId, ...text });
      await pushToUser(a.userId, text);
    } else {
      const acct = await Account.findOne({ _id: a.accountId, userId: a.userId });
      if (!acct) throw new Error("Account gone");
      await sendMail(acct.email, text);
    }
    res.sent++;
  } catch (e) {
    res.failed++;
    console.error("alert delivery failed", (e as Error).message);
    if (claimed.attempts + 1 < MAX_TRIES) await Alert.updateOne({ _id: a._id }, { $set: { sentAt: null } });
  }
}

/** Deliver what is due. Each alert is claimed first, so two overlapping runs never send it twice. */
export async function deliverDue(now = new Date()): Promise<{ sent: number; dropped: number; failed: number }> {
  const res = { sent: 0, dropped: 0, failed: 0 };
  await Promise.all((await dueAlerts(now)).map((a) => deliverOne(a, now, res)));
  return res;
}

/** Deliver one alert named by a verified QStash call. Allows 2 s of early arrival. Does nothing if it was deleted, moved to later, or already sent. */
export async function deliverById(id: Types.ObjectId, now = new Date()): Promise<{ sent: number; dropped: number; failed: number }> {
  const res = { sent: 0, dropped: 0, failed: 0 };
  await Promise.all((await dueAlerts(new Date(now.getTime() + 2000), { _id: id }, 1)).map((a) => deliverOne(a, now, res)));
  return res;
}
