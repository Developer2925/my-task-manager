import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

const MAX_AHEAD_MS = 7 * 86_400_000; // shortcut: longer delays are left to the per-minute cron, which still fires them within a minute
const SKEW_S = 5;

const eq = (a: string, b: string) => {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
};

/** Check the `Upstash-Signature` JWT (HS256) against the signing keys: signature, issuer, URL, body hash and time window. */
export function verifyQstash(token: string | null, body: string, url: string, keys: string[], nowS = Math.floor(Date.now() / 1000)): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [h, c, sig] = parts;
  try {
    if (JSON.parse(Buffer.from(h, "base64url").toString()).alg !== "HS256") return false;
    const claims = JSON.parse(Buffer.from(c, "base64url").toString()) as Record<string, unknown>;
    const signed = keys.filter(Boolean).some((k) => eq(createHmac("sha256", k).update(`${h}.${c}`).digest("base64url"), sig));
    if (!signed) return false;
    if (claims.iss !== "Upstash" || claims.sub !== url) return false;
    if (typeof claims.exp !== "number" || typeof claims.nbf !== "number") return false;
    if (nowS > claims.exp + SKEW_S || nowS < claims.nbf - SKEW_S) return false;
    const want = createHash("sha256").update(body).digest("base64url");
    return typeof claims.body === "string" && eq(claims.body.replace(/=+$/, ""), want);
  } catch {
    return false;
  }
}

export type QstashCfg = { token: string; baseUrl: string; destination: string };

export const qstashCfg = (): QstashCfg => ({ token: env.qstashToken, baseUrl: env.qstashUrl, destination: `${env.appUrl}/api/qstash/alert` });

/** Ask QStash to call our receiver at `fireAt`. Best effort: the cron stays the safety net, so a failure only costs the exact timing. */
export async function publishAlert(alertId: string, fireAt: Date, now = new Date(), cfg: QstashCfg = qstashCfg(), f: typeof fetch = fetch): Promise<boolean> {
  const ahead = fireAt.getTime() - now.getTime();
  if (!cfg.token || ahead <= 0 || ahead > MAX_AHEAD_MS) return false;
  try {
    const r = await f(`${cfg.baseUrl}/v2/publish/${cfg.destination}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json", "Upstash-Not-Before": String(Math.floor(fireAt.getTime() / 1000)), "Upstash-Retries": "2" },
      body: JSON.stringify({ alertId }),
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) console.error("qstash publish failed", r.status);
    return r.ok;
  } catch (e) {
    console.error("qstash publish failed", (e as Error).message);
    return false;
  }
}
