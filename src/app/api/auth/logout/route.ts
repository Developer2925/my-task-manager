import { route } from "@/lib/guard";
import { SESSION_COOKIE } from "@/lib/session";

export const POST = route(
  async () => {
    const res = Response.json({ ok: true });
    res.headers.append("set-cookie", `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
    return res;
  },
  { auth: false },
);
