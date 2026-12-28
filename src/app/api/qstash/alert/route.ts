import { z } from "zod";
import { route, HttpError, oid } from "@/lib/guard";
import { deliverById } from "@/lib/deliver";
import { verifyQstash, qstashCfg } from "@/lib/qstash";
import { env } from "@/lib/env";

const payload = z.strictObject({ alertId: z.string().length(24) });

// Called by QStash at an alert's exact time. Not a browser route, so it skips the origin check and proves itself with the signature instead.
export const POST = route(
  async (req) => {
    const raw = await req.text();
    if (!verifyQstash(req.headers.get("upstash-signature"), raw, qstashCfg().destination, env.qstashKeys)) throw new HttpError(401, "Unauthorized");
    let parsed: z.infer<typeof payload>;
    try {
      parsed = payload.parse(JSON.parse(raw));
    } catch {
      throw new HttpError(400, "Bad body");
    }
    return deliverById(oid(parsed.alertId));
  },
  { auth: false, external: true },
);
