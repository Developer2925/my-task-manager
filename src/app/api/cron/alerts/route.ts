import { route, HttpError } from "@/lib/guard";
import { checkCronSecret } from "@/lib/cron";
import { deliverDue } from "@/lib/deliver";
import { env } from "@/lib/env";

// Called every minute by the scheduler with `Authorization: Bearer <CRON_SECRET>`.
export const GET = route(
  async (req) => {
    if (!checkCronSecret(req.headers.get("authorization"), env.cronSecret)) throw new HttpError(401, "Unauthorized");
    return deliverDue();
  },
  { auth: false },
);
