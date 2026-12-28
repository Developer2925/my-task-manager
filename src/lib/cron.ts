import { createHash, timingSafeEqual } from "node:crypto";

const h = (s: string) => createHash("sha256").update(s).digest();

/** The scheduler proves itself with `Authorization: Bearer <CRON_SECRET>`. No secret configured means nobody gets in. */
export function checkCronSecret(header: string | null, secret: string): boolean {
  if (!secret || !header) return false;
  return timingSafeEqual(h(header), h(`Bearer ${secret}`));
}
