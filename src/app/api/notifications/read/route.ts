import { z } from "zod";
import { route, body, oid } from "@/lib/guard";
import { Notification } from "@/lib/models";

const readBody = z.strictObject({ ids: z.array(z.string().max(40)).max(100).optional(), all: z.boolean().optional() });

export const POST = route(async (req, { uid }) => {
  const b = await body(req, readBody);
  const filter = b.all ? { userId: uid, readAt: null } : { userId: uid, readAt: null, _id: { $in: (b.ids ?? []).map(oid) } };
  await Notification.updateMany(filter, { $set: { readAt: new Date() } });
  return { ok: true };
});
