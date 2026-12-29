import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";
import { INTRO_COOKIE, introFlag } from "@/lib/intro";
import { SIDEBAR_COOKIE, sidebarCollapsed } from "@/lib/sidebar";
import { Shell } from "@/components/shell/Shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await readSession())) redirect("/login");
  const jar = await cookies();
  return <Shell intro={introFlag(jar.get(INTRO_COOKIE)?.value)} collapsed={sidebarCollapsed(jar.get(SIDEBAR_COOKIE)?.value)}>{children}</Shell>;
}
