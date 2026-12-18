"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotionConfig, motion } from "motion/react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Toaster } from "@/components/ui/Toast";
import { Cursor } from "@/components/fx/Cursor";
import { ClickFX } from "@/components/fx/ClickFX";
import { useMe } from "@/lib/client/api";
import { cn } from "@/lib/client/util";
import { Logo } from "@/components/ui/Logo";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/today", label: "Today", icon: "sun" },
  { href: "/tasks", label: "Tasks", icon: "tasks" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/work", label: "Work", icon: "clock" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

function Sidebar({ path }: { path: string }) {
  const { data: me } = useMe();
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col gap-6 bg-page px-3 py-5 md:flex">
      <Logo size={24} className="gap-2 px-3 text-sm" />
      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {NAV.filter((n) => n.href !== "/settings").map((n) => {
          const on = path.startsWith(n.href);
          return (
            <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={cn("press relative flex h-9 items-center gap-3 rounded-control px-3 text-sm", on ? "font-medium text-text" : "text-text-2 hover:bg-hover")}>
              {on && <motion.span layoutId="nav-on" className="absolute inset-0 rounded-control bg-surface shadow-1" transition={{ type: "spring", duration: 0.3, bounce: 0.1 }} />}
              <Icon name={n.icon} size={16} className="relative" />
              <span className="relative">{n.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="min-h-0 flex-1">
        <p className="px-3 pb-1 text-xs text-text-3">Accounts</p>
        <ul className="flex flex-col gap-0.5">
          {me?.accounts.map((a) => (
            <li key={a.id} className="flex h-8 items-center gap-2 px-3 text-sm text-text-2">
              <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--acc-${a.color})` }} />
              <span className="truncate">{a.email}</span>
              {a.id === me.primaryAccountId && <span className="ml-auto text-xs text-text-3">Primary</span>}
            </li>
          ))}
        </ul>
      </div>
      <Link href="/settings" aria-current={path.startsWith("/settings") ? "page" : undefined} className={cn("press flex h-9 items-center gap-3 rounded-control px-3 text-sm", path.startsWith("/settings") ? "bg-surface font-medium shadow-1" : "text-text-2 hover:bg-hover")}>
        <Icon name="settings" size={16} />
        Settings
      </Link>
    </aside>
  );
}

function TabBar({ path }: { path: string }) {
  return (
    <nav aria-label="Main" className="glass fixed bottom-[calc(28px+env(safe-area-inset-bottom))] left-1/2 z-30 flex h-16 w-72 -translate-x-1/2 items-center justify-around rounded-full bg-[color-mix(in_srgb,var(--surface)_72%,transparent)] px-2 shadow-3 backdrop-blur-[24px] md:hidden">
      {NAV.map((n) => {
        const on = path.startsWith(n.href);
        return (
          <Link key={n.href} href={n.href} aria-label={n.label} title={n.label} aria-current={on ? "page" : undefined} className={cn("press relative flex size-12 items-center justify-center rounded-full", on ? "text-on-ink" : "text-text-2")}>
            {on && <motion.span layoutId="tab-on" className="absolute inset-1 rounded-full bg-ink" transition={{ type: "spring", duration: 0.3, bounce: 0.1 }} />}
            <Icon name={n.icon} size={20} className="relative" />
          </Link>
        );
      })}
    </nav>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <MotionConfig reducedMotion="user">
      <Cursor />
      <ClickFX />
      <Sidebar path={path} />
      <main className="min-h-dvh px-4 pt-6 pb-32 md:ml-60 md:px-8 md:pt-8 md:pb-12">{children}</main>
      <TabBar path={path} />
      <Toaster />
    </MotionConfig>
  );
}
