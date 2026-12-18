import { route, body, oid } from "@/lib/guard";
import { findAccount } from "@/lib/google";
import { Account, Task, User } from "@/lib/models";
import { accountPatch } from "@/lib/schemas";

type P = { id: string };

export const PATCH = route<P>(async (req, { uid, params }) => {
  const a = await findAccount(uid, params.id);
  const b = await body(req, accountPatch);
  if (b.color) a.color = b.color;
  if (b.calendars) {
    const sel = new Map(b.calendars.map((c) => [c.calId, c.selected]));
    for (const c of a.calendars) if (sel.has(c.calId)) c.selected = sel.get(c.calId)!;
  }
  await a.save();
  return { ok: true };
});

export const DELETE = route<P>(async (_req, { uid, params }) => {
  const a = await findAccount(uid, params.id);
  await Account.deleteOne({ _id: a._id });
  // Events stay in Google. Tasks lose their link to the removed account.
  await Task.updateMany({ userId: uid, "schedule.accountId": a._id }, { $unset: { schedule: "" } });
  const u = await User.findById(uid);
  if (u && String(u.primaryAccountId) === params.id) {
    const next = await Account.findOne({ userId: uid }).sort({ createdAt: 1 });
    await User.updateOne({ _id: uid }, { primaryAccountId: next ? oid(String(next._id)) : null });
  }
  return { ok: true };
});
