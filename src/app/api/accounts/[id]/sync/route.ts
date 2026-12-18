import { route } from "@/lib/guard";
import { findAccount, syncCalendars } from "@/lib/google";

export const POST = route<{ id: string }>(async (_req, { uid, params }) => {
  const a = await findAccount(uid, params.id);
  await syncCalendars(a);
  return { calendars: a.calendars.length };
});
