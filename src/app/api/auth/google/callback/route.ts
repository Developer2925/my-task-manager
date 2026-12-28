import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { db } from "@/lib/db";
import { safeEqual, seal } from "@/lib/crypto";
import { exchangeCode, syncCalendars, userinfo } from "@/lib/google";
import { clearCookie, readSession, sessionCookie, signSession } from "@/lib/session";
import { Account, User } from "@/lib/models";
import { redirectTo } from "@/lib/redirect";
import { introCookie } from "@/lib/intro";
import { oauthFailure } from "@/lib/oauth-error";

const back = (path: string) => redirectTo(`${env.appUrl}${path}`);

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const jar = await cookies();
  const state = q.get("state") ?? "";
  const saved = jar.get("oauth_state")?.value ?? "";
  jar.set(clearCookie("oauth_state"));
  if (!saved || !safeEqual(state, saved)) return back("/login?error=state");
  const add = state.startsWith("add.");
  if (q.get("error") || !q.get("code")) return back(add ? "/settings?error=denied" : "/login?error=denied");
  try {
    await db();
    const t = await exchangeCode(q.get("code")!);
    const me = await userinfo(t.access_token);
    const sessionUid = add ? await readSession() : null;
    if (add && !sessionUid) return back("/login");

    let acc = await Account.findOne({ googleSub: me.sub });
    if (acc && sessionUid && String(acc.userId) !== sessionUid) return back("/settings?error=account_in_use");
    if (!acc) {
      if (!t.refresh_token) return back(add ? "/settings?error=no_refresh" : "/login?error=no_refresh");
      let uid = sessionUid;
      if (!uid) uid = String((await User.create({ name: me.name ?? me.email }))._id);
      const count = await Account.countDocuments({ userId: uid });
      acc = new Account({ userId: uid, googleSub: me.sub, email: me.email, name: me.name ?? "", picture: me.picture ?? "", color: (count % 6) + 1, refreshTokenEnc: seal(t.refresh_token) });
      if (count === 0) await User.updateOne({ _id: uid }, { primaryAccountId: acc._id });
    } else {
      if (t.refresh_token) acc.refreshTokenEnc = seal(t.refresh_token);
      acc.needsReauth = false;
      acc.email = me.email;
      acc.name = me.name ?? acc.name;
      acc.picture = me.picture ?? acc.picture;
    }
    acc.accessTokenEnc = seal(t.access_token);
    acc.accessExpiresAt = new Date(Date.now() + t.expires_in * 1000);
    await acc.save();
    await syncCalendars(acc).catch(() => {});
    const res = back(add ? "/settings" : "/today");
    if (!add) {
      res.headers.append("set-cookie", cookieHeader(await signSession(String(acc.userId))));
      res.headers.append("set-cookie", introCookie(sessionCookie("").secure)); // plays the intro once, before Today
    }
    return res;
  } catch (e) {
    console.error("oauth callback", (e as Error).message);
    const why = oauthFailure(e);
    return back(add ? `/settings?error=${why}` : `/login?error=${why}`);
  }
}

function cookieHeader(token: string): string {
  const c = sessionCookie(token);
  return `${c.name}=${c.value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${c.maxAge}${c.secure ? "; Secure" : ""}`;
}
