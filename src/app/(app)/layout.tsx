import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";
import { Shell } from "@/components/shell/Shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await readSession())) redirect("/login");
  return <Shell>{children}</Shell>;
}
