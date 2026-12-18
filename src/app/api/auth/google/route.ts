import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { rand } from "@/lib/crypto";
import { authUrl } from "@/lib/google";
import { readSession } from "@/lib/session";

// GET (navigation, so no Origin check): starts OAuth. ?mode=add attaches to the signed-in user.
export async function GET(req: Request) {
  if (!env.googleOn) return Response.redirect(`${env.appUrl}/login?error=google_not_configured`, 302);
  const add = new URL(req.url).searchParams.get("mode") === "add";
  if (add && !(await readSession())) return Response.redirect(`${env.appUrl}/login`, 302);
  const state = `${add ? "add" : "login"}.${rand(24)}`;
  (await cookies()).set({ name: "oauth_state", value: state, httpOnly: true, sameSite: "lax", secure: env.appUrl.startsWith("https://"), path: "/api/auth/google", maxAge: 600 });
  return Response.redirect(authUrl(state), 302);
}
