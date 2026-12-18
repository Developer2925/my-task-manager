import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { env } from "./env";

export const SESSION_COOKIE = "sid";
const MAX_AGE = 60 * 60 * 24 * 30;
const secret = () => new TextEncoder().encode(env.sessionSecret);
const secure = () => env.appUrl.startsWith("https://");

export async function signSession(uid: string): Promise<string> {
  return new SignJWT({ uid })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
}

export async function readSession(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return typeof payload.uid === "string" ? payload.uid : null;
  } catch {
    return null;
  }
}

export const sessionCookie = (token: string) =>
  ({ name: SESSION_COOKIE, value: token, httpOnly: true, sameSite: "lax", secure: secure(), path: "/", maxAge: MAX_AGE }) as const;

export const clearCookie = (name: string) =>
  ({ name, value: "", httpOnly: true, sameSite: "lax", secure: secure(), path: "/", maxAge: 0 }) as const;
