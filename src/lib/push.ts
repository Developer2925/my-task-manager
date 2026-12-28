import { sendNotification, setVapidDetails } from "web-push";
import { z } from "zod";
import { env } from "./env";

// The server posts to the endpoint a browser hands over, so only the real push services are accepted.
const EXACT = new Set(["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com"]);
const SUFFIX = [".push.services.mozilla.com", ".push.apple.com", ".notify.windows.com"];

export function isPushEndpoint(raw: string): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return false;
  return EXACT.has(u.hostname) || SUFFIX.some((s) => u.hostname.endsWith(s));
}

const b64url = z.string().min(1).max(200).regex(/^[A-Za-z0-9_-]+$/);
export const pushSubSchema = z.strictObject({
  endpoint: z.string().max(500).refine(isPushEndpoint, "Not a push service"),
  keys: z.strictObject({ p256dh: b64url, auth: b64url }),
});
export type PushSubInput = z.infer<typeof pushSubSchema>;

export const pushOn = () => Boolean(env.vapidPublic && env.vapidPrivate && env.vapidSubject);

export interface PushPayload { title: string; body: string; url: string }

/** Returns "gone" when the browser dropped the subscription, so it can be deleted. */
export async function sendPush(sub: PushSubInput, payload: PushPayload): Promise<"ok" | "gone"> {
  setVapidDetails(env.vapidSubject, env.vapidPublic, env.vapidPrivate);
  try {
    await sendNotification(sub, JSON.stringify(payload), { TTL: 3600, urgency: "high" });
    return "ok";
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    if (code === 404 || code === 410) return "gone";
    throw e;
  }
}
