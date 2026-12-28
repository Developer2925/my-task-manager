import { z } from "zod";
import { route, body } from "@/lib/guard";
import { PushSub } from "@/lib/models";
import { pushSubSchema } from "@/lib/push";

const MAX_DEVICES = 10;
const endpointBody = z.strictObject({ endpoint: z.string().max(500) });

export const POST = route(async (req, { uid }) => {
  const b = await body(req, pushSubSchema);
  const ua = (req.headers.get("user-agent") ?? "").slice(0, 200);
  // An endpoint belongs to one user: a device that signs in as someone else moves it.
  await PushSub.updateOne({ endpoint: b.endpoint }, { $set: { userId: uid, p256dh: b.keys.p256dh, auth: b.keys.auth, userAgent: ua } }, { upsert: true });
  const all = await PushSub.find({ userId: uid }).sort({ updatedAt: -1 }).select("_id").lean();
  if (all.length > MAX_DEVICES) await PushSub.deleteMany({ _id: { $in: all.slice(MAX_DEVICES).map((s) => s._id) } });
  return { ok: true };
});

export const DELETE = route(async (req, { uid }) => {
  const b = await body(req, endpointBody);
  await PushSub.deleteOne({ userId: uid, endpoint: b.endpoint });
  return { ok: true };
});
