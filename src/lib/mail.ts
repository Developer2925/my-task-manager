import { env } from "./env";

export interface Mail {
  sender: { email: string; name: string };
  to: { email: string }[];
  subject: string;
  textContent: string;
}

const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

/** Plain text only: the event title is somebody's free text and is never put into HTML. */
export function buildMail(sender: Mail["sender"], to: string, n: { title: string; body: string }): Mail {
  const title = oneLine(n.title);
  return {
    sender,
    to: [{ email: to }],
    subject: `Reminder: ${title}`.slice(0, 140),
    textContent: `${title}\n${oneLine(n.body)}\n\nSent by My Task Manager.`,
  };
}

/** Brevo transactional email. Needs BREVO_API_KEY and a verified BREVO_SENDER_EMAIL. */
export async function sendMail(to: string, n: { title: string; body: string }): Promise<void> {
  if (!env.brevoKey || !env.brevoSender) throw new Error("Email is not configured");
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.brevoKey, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(buildMail({ email: env.brevoSender, name: "My Task Manager" }, to, n)),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Brevo ${r.status}`);
}
