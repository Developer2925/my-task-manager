import { route, body, oid } from "@/lib/guard";
import { Notification } from "@/lib/models";
import { notificationsDelete } from "@/lib/schemas";

/** Read or unread, only the caller's own rows. Other users' ids match nothing. */
export const POST = route(async (req, { uid }) => {
  const b = await body(req, notificationsDelete);
  const r = await Notification.deleteMany({ userId: uid, _id: { $in: b.ids.map(oid) } });
  return { deleted: r.deletedCount };
});
