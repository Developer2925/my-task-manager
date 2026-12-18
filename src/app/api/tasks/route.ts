import type { QueryFilter } from "mongoose";
import { route, body, HttpError } from "@/lib/guard";
import { Task, type ITask } from "@/lib/models";
import { taskCreate } from "@/lib/schemas";
import { syncSchedule } from "@/lib/taskEvents";
import { DATE_RE } from "@/lib/dates";
import { settleCompletion, NEED_REASON } from "@/lib/completion";

export const GET = route(async (req, { uid }) => {
  const q = new URL(req.url).searchParams;
  const f: QueryFilter<ITask> = { userId: uid, archivedAt: q.get("archived") === "1" ? { $ne: null } : null };
  const wd = q.get("workDate");
  if (wd) {
    if (!DATE_RE.test(wd)) throw new HttpError(400, "Bad workDate");
    f.workDate = wd;
  }
  const st = q.get("status");
  if (st && ["todo", "doing", "blocked", "done"].includes(st)) f.status = st as ITask["status"];
  const tasks = await Task.find(f).sort({ order: 1 }).limit(1000).lean();
  return { tasks };
});

export const POST = route(async (req, { uid }) => {
  const b = await body(req, taskCreate);
  const { schedule, ...rest } = b;
  const t = new Task({ ...rest, userId: uid, order: b.order ?? Date.now(), doneAt: b.status === "done" ? new Date() : null });
  const c = settleCompletion(t);
  if (!c) throw new HttpError(400, NEED_REASON);
  t.set(c);
  if (schedule) await syncSchedule(uid, t, schedule);
  await t.save();
  return Response.json({ task: t.toJSON() }, { status: 201 });
});
