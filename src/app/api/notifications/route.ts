import { route } from "@/lib/guard";
import { Notification } from "@/lib/models";

export const GET = route(async (_req, { uid }) => {
  const [rows, unread] = await Promise.all([Notification.find({ userId: uid }).sort({ createdAt: -1 }).limit(100).lean(), Notification.countDocuments({ userId: uid, readAt: null })]);
  return {
    unread,
    items: rows.map((n) => ({ id: String(n._id), title: n.title, body: n.body, createdAt: n.createdAt.toISOString(), read: !!n.readAt })),
  };
});
