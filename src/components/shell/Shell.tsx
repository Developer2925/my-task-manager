"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotionConfig, motion } from "motion/react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { Toaster } from "@/components/ui/Toast";
import { SignOut } from "./SignOut";
import { UpdatePrompt } from "./UpdatePrompt";
import { Intro } from "./Intro";
import { ClickFX } from "@/components/fx/ClickFX";
import { refresh, useMe, useNotifications } from "@/lib/client/api";
import { cn } from "@/lib/client/util";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/today", label: "Today", icon: "sun" },
  { href: "/tasks", label: "Tasks", icon: "tasks" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/work", label: "Work", icon: "clock" },
  { href: "/expenses", label: "Expenses", icon: "yen" },
  { href: "/notifications", label: "Notifications", icon: "bell" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

/** Unread count as a small pill. Nothing when there is none. */
function Count({ n, className }: { n: number; className?: string }) {
  if (n <= 0) return null;
  return <span aria-label={`${n} unread`} className={cn("mono flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1.5 text-[11px] leading-none font-medium text-white", className)}>{n > 99 ? "99+" : n}</span>;
}

function NavItem({ href, label, icon, on, motionId, count }: { href: string; label: string; icon: IconName; on: boolean; motionId?: string; count?: number }) {
  return (
    <Link href={href} aria-current={on ? "page" : undefined} className={cn("press relative flex h-9 items-center gap-2 rounded-control px-3 text-sm", on ? "font-medium text-text" : "text-text-2 hover:bg-hover")}>
      {on && <motion.span layoutId={motionId ?? "nav-on"} className="absolute inset-0 rounded-control bg-surface shadow-1" transition={{ type: "spring", duration: 0.3, bounce: 0.1 }} />}
      <Icon name={icon} size={16} className="relative" />
      <span className="relative">{label}</span>
      {count ? <Count n={count} className="relative ml-auto" /> : null}
    </Link>
  );
}

function Sidebar({ path, unread }: { path: string; unread: number }) {
  const { data: me } = useMe();
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-[232px] flex-col gap-6 border-r border-hairline bg-page px-4 pt-6 pb-4 md:flex">
      <Link href="/today" data-brand aria-label="tasky, Today" className="press self-start rounded-control text-text"><Logo size={22} className="gap-2 text-base leading-[22px]" /></Link>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {NAV.filter((n) => n.href !== "/settings" && n.href !== "/notifications").map((n) => <NavItem key={n.href} {...n} on={path.startsWith(n.href)} />)}
      </nav>
      <div className="flex min-h-0 flex-col gap-2">
        <p className="text-xs leading-4 font-medium text-text-3">Accounts</p>
        <ul className="flex flex-col gap-2">
          {me?.accounts.map((a) => (
            <li key={a.id} className="flex items-center gap-2 px-2 py-1 text-xs leading-4 text-text-2">
              <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--acc-${a.color})` }} />
              <span className="truncate">{a.email}</span>
              {a.id === me.primaryAccountId && <span className="ml-auto text-accent-text">Primary</span>}
            </li>
          ))}
        </ul>
      </div>
      <nav aria-label="Secondary" className="mt-auto flex flex-col gap-1">
        <NavItem href="/notifications" label="Notifications" icon="bell" on={path.startsWith("/notifications")} motionId="nav-on-3" count={unread} />
        <Link href="/tasks?archive=1" className="press flex h-9 items-center gap-2 rounded-control px-3 text-sm text-text-2 hover:bg-hover"><Icon name="archive" size={16} />Archive</Link>
        <NavItem href="/settings" label="Settings" icon="settings" on={path.startsWith("/settings")} motionId="nav-on-2" />
        <SignOut nav />
      </nav>
    </aside>
  );
}

function TabBar({ path, unread }: { path: string; unread: number }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex h-[calc(64px+env(safe-area-inset-bottom))] items-center justify-around bg-surface px-2 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-6 before:bg-gradient-to-t before:from-surface before:to-transparent pb-[env(safe-area-inset-bottom)] md:hidden">
      {NAV.map((n) => {
        const on = path.startsWith(n.href);
        return (
          <Link key={n.href} href={n.href} aria-label={n.href === "/notifications" && unread ? `${n.label}, ${unread} unread` : n.label} title={n.label} aria-current={on ? "page" : undefined} className={cn("press relative flex size-12 items-center justify-center rounded-full transition-colors duration-200", on ? "text-accent-text" : "text-text-2")}>
            <Icon name={n.icon} size={20} className={cn("transition-transform duration-200 ease-out", on && "scale-125")} />
            {n.href === "/notifications" && unread > 0 && <Count n={unread} className="absolute top-0.5 right-0.5 h-4 min-w-4 px-1 text-[10px]" />}
          </Link>
        );
      })}
    </nav>
  );
}

export function Shell({ children, intro = false }: { children: React.ReactNode; intro?: boolean }) {
  const path = usePathname();
  const [playing, setPlaying] = useState(intro); // read once: a later refresh of the layout must not cut the intro short
  const unread = useNotifications(true).data?.unread ?? 0;
  // The service worker pings open windows when a push lands: reload the list and badge now instead of at the next poll.
  useEffect(() => {
    const sw = navigator.serviceWorker;
    if (!sw) return;
    const onMsg = (e: MessageEvent) => { if (e.data?.type === "tasky:push") void refresh("/api/notifications"); };
    sw.addEventListener("message", onMsg);
    return () => sw.removeEventListener("message", onMsg);
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      {playing && <Intro onDone={() => setPlaying(false)} />}
      <ClickFX />
      <Sidebar path={path} unread={unread} />
      <main className="min-h-dvh max-md:h-dvh max-md:overflow-y-auto max-md:overscroll-none px-4 pt-0 pb-[calc(128px+env(safe-area-inset-bottom))] md:ml-[232px] md:px-8 md:pt-0 md:pb-12">{children}</main>
      <TabBar path={path} unread={unread} />
      <UpdatePrompt />
      <Toaster />
    </MotionConfig>
  );
}
