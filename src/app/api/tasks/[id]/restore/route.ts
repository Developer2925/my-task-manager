import { route, HttpError } from "@/lib/guard";
import { Task } from "@/lib/models";

export const POST = route<{ id: string }>(async (_req, { uid, params }) => {
  const r = await Task.updateOne({ _id: params.id, userId: uid }, { archivedAt: null });
  if (!r.matchedCount) throw new HttpError(404, "Task not found");
  return { ok: true };
});
