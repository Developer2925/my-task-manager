import { route, body, HttpError } from "@/lib/guard";
import { Task } from "@/lib/models";
import { taskPatch } from "@/lib/schemas";
import { dropEvent, syncSchedule } from "@/lib/taskEvents";
import { nextDue } from "@/lib/dates";
import { settleCompletion, NEED_REASON } from "@/lib/completion";

type P = { id: string };

export const PATCH = route<P>(async (req, { uid, params }) => {
  const t = await Task.findOne({ _id: params.id, userId: uid });
  if (!t) throw new HttpError(404, "Task not found");
  const b = await body(req, taskPatch);
  const { schedule, ...rest } = b;
  const wasDone = t.status === "done";
  for (const [k, v] of Object.entries(rest)) if (v !== undefined) t.set(k, v);
  if (b.status && b.status !== "done") t.doneAt = null;
  if (b.status === "done" && !wasDone) t.doneAt = new Date();
  const c = settleCompletion(t);
  if (!c) throw new HttpError(400, NEED_REASON);
  t.set(c);
  if (schedule !== undefined || t.schedule?.eventId) await syncSchedule(uid, t, schedule);
  await t.save();

  // Recurring: completing the task creates the next one.
  let spawned = null;
  if (b.status === "done" && !wasDone && t.repeat !== "none" && t.due) {
    const due = nextDue(t.due, t.repeat);
    if (due) {
      spawned = await Task.create({
        userId: uid, title: t.title, notes: t.notes, priority: t.priority, due, dueTime: t.dueTime, labels: t.labels,
        subtasks: t.subtasks.map((s) => ({ ...s, done: false })), repeat: t.repeat, remindMin: t.remindMin, order: Date.now(),
      });
    }
  }
  return { task: t.toJSON(), spawned: spawned?.toJSON() ?? null };
});

// Soft delete (archive) by default so the UI can undo. ?hard=1 removes it and its Google event.
export const DELETE = route<P>(async (req, { uid, params }) => {
  const t = await Task.findOne({ _id: params.id, userId: uid });
  if (!t) throw new HttpError(404, "Task not found");
  if (new URL(req.url).searchParams.get("hard") === "1") {
    await dropEvent(uid, t);
    await t.deleteOne();
  } else {
    t.archivedAt = new Date();
    await t.save();
  }
  return { ok: true };
});
