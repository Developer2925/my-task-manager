import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";
import { INTRO_COOKIE, introFlag } from "@/lib/intro";
import { Shell } from "@/components/shell/Shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await readSession())) redirect("/login");
  const intro = introFlag((await cookies()).get(INTRO_COOKIE)?.value);
  return <Shell intro={intro}>{children}</Shell>;
}
