import { route, body, oid, HttpError } from "@/lib/guard";
import { Account, User } from "@/lib/models";
import { mePatch } from "@/lib/schemas";

const pub = (a: InstanceType<typeof Account>) => ({
  id: String(a._id), email: a.email, name: a.name, picture: a.picture, color: a.color, isDev: a.isDev, needsReauth: a.needsReauth,
  calendars: a.calendars.map((c) => ({ calId: c.calId, summary: c.summary, color: c.color, selected: c.selected, accessRole: c.accessRole, primary: c.primary })),
});

async function snapshot(uid: ReturnType<typeof oid>) {
  const [u, accs] = await Promise.all([User.findById(uid).lean(), Account.find({ userId: uid }).sort({ createdAt: 1 })]);
  if (!u) throw new HttpError(401, "Sign in required");
  return { id: String(u._id), name: u.name, primaryAccountId: u.primaryAccountId ? String(u.primaryAccountId) : null, settings: u.settings, accounts: accs.map(pub) };
}

export const GET = route(async (_r, { uid }) => snapshot(uid));

export const PATCH = route(async (req, { uid }) => {
  const b = await body(req, mePatch);
  const $set: Record<string, unknown> = {};
  if (b.name !== undefined) $set.name = b.name;
  if (b.primaryAccountId) {
    if (!(await Account.exists({ _id: b.primaryAccountId, userId: uid }))) throw new HttpError(404, "Account not found");
    $set.primaryAccountId = oid(b.primaryAccountId);
  }
  for (const [k, v] of Object.entries(b.settings ?? {})) {
    if (v === undefined) continue;
    if (k === "fullDay" || k === "halfDay" || k === "pay") for (const [kk, vv] of Object.entries(v as object)) $set[`settings.${k}.${kk}`] = vv;
    else $set[`settings.${k}`] = v;
  }
  if (Object.keys($set).length) await User.updateOne({ _id: uid }, { $set });
  return snapshot(uid);
});
