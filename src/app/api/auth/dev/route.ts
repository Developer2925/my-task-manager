import { env } from "@/lib/env";
import { route, HttpError } from "@/lib/guard";
import { seal } from "@/lib/crypto";
import { Account, User } from "@/lib/models";
import { sessionCookie, signSession } from "@/lib/session";
import { introCookie } from "@/lib/intro";

// Local development only: active when Google credentials are unset and NODE_ENV is not production.
export const POST = route(
  async () => {
    if (!env.devLogin) throw new HttpError(404, "Not found");
    let acc = await Account.findOne({ googleSub: "dev-1" });
    if (!acc) {
      const u = await User.create({ name: "Dev user" });
      acc = await Account.create({ userId: u._id, googleSub: "dev-1", email: "dev@example.test", name: "Dev user", color: 1, isDev: true, refreshTokenEnc: seal("dev") });
      await User.updateOne({ _id: u._id }, { primaryAccountId: acc._id });
    }
    const c = sessionCookie(await signSession(String(acc.userId)));
    const res = Response.json({ ok: true });
    res.headers.append("set-cookie", `${c.name}=${c.value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${c.maxAge}`);
    res.headers.append("set-cookie", introCookie(c.secure));
    return res;
  },
  { auth: false },
);
