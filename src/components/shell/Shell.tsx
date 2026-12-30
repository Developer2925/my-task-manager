"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotionConfig, motion } from "motion/react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Logo, LogoMark } from "@/components/ui/Logo";
import { Toaster } from "@/components/ui/Toast";
import { SignOut } from "./SignOut";
import { UpdatePrompt } from "./UpdatePrompt";
import { Intro } from "./Intro";
import { Tip, tipHost } from "./Tip";
import { QuickAdd } from "./QuickAdd";
import { ClickFX } from "@/components/fx/ClickFX";
import { refresh, useMe, useNotifications } from "@/lib/client/api";
import { cn } from "@/lib/client/util";
import { sidebarCookie } from "@/lib/sidebar";
import { hasQuickAdd } from "@/lib/quickadd";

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

/** A sidebar row. Collapsed it is an icon square, and its label moves to a tooltip. */
const row = (collapsed: boolean) => cn("press relative flex h-9 items-center rounded-control text-sm", collapsed ? "tip-host w-9 justify-center" : "gap-2 px-3");

function NavItem({ href, label, icon, on, collapsed, motionId, layoutKey, count }: { href: string; label: string; icon: IconName; on: boolean; collapsed: boolean; motionId?: string; layoutKey?: string; count?: number }) {
  return (
    <Link href={href} aria-current={on ? "page" : undefined} {...(collapsed ? tipHost : {})} className={cn(row(collapsed), on ? "font-medium text-text" : "text-text-2 hover:bg-hover")}>
      {/* layoutDependency: the highlight glides on a page change, not when the sidebar changes width. */}
      {on && <motion.span layoutId={motionId ?? "nav-on"} layoutDependency={layoutKey} className="absolute inset-0 rounded-control bg-surface shadow-1" transition={{ type: "spring", duration: 0.3, bounce: 0.1 }} />}
      <Icon name={icon} size={16} className="relative shrink-0" />
      <span className={collapsed ? "sr-only" : "rail-label relative truncate"}>{label}</span>
      {count ? (collapsed
        ? <><span aria-hidden className="absolute -top-0.5 -right-0.5"><Count n={count} className="h-4 min-w-4 px-1 text-[10px]" /></span><span className="sr-only">{count} unread</span></>
        : <Count n={count} className="relative ml-auto" />) : null}
      {collapsed && <Tip label={label} />}
    </Link>
  );
}

function Sidebar({ path, unread, collapsed, onToggle }: { path: string; unread: number; collapsed: boolean; onToggle: () => void }) {
  const { data: me } = useMe();
  const nav = { collapsed, layoutKey: path };
  const toggle = collapsed ? "Expand sidebar" : "Collapse sidebar";
  return (
    <aside id="sidebar" className={cn("fixed inset-y-0 left-0 z-30 hidden w-[var(--sidebar)] flex-col gap-6 border-r border-hairline bg-page pt-6 pb-4 transition-[width] duration-200 ease-out md:flex", collapsed ? "items-center" : "px-4")}>
      {/* Collapsed, the mark is not a landing spot for the sign-in intro: the lockup would shrink to its width. */}
      <Link href="/today" data-brand={collapsed ? undefined : true} aria-label="tasky, Today" className={cn("press rounded-control text-text", !collapsed && "self-start")}>
        {collapsed ? <LogoMark size={22} /> : <Logo size={22} className="gap-2 text-base leading-[22px]" />}
      </Link>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {NAV.filter((n) => n.href !== "/settings" && n.href !== "/notifications").map((n) => <NavItem key={n.href} {...n} {...nav} on={path.startsWith(n.href)} />)}
      </nav>
      <div className="flex min-h-0 flex-col gap-2">
        {!collapsed && <p className="rail-label truncate text-xs leading-4 font-medium text-text-3">Accounts</p>}
        <ul className={cn("flex flex-col", collapsed ? "gap-1" : "gap-2")}>
          {me?.accounts.map((a) => (
            <li key={a.id} tabIndex={collapsed ? 0 : undefined} {...(collapsed ? tipHost : {})} className={cn("flex items-center rounded-control text-xs leading-4 text-text-2", collapsed ? "tip-host relative size-5 justify-center" : "gap-2 px-2 py-1")}>
              <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--acc-${a.color})` }} />
              <span className={collapsed ? "sr-only" : "rail-label truncate"}>{a.email}</span>
              {!collapsed && a.id === me.primaryAccountId && <span className="rail-label ml-auto text-accent-text">Primary</span>}
              {collapsed && <Tip label={a.email} />}
            </li>
          ))}
        </ul>
      </div>
      <nav aria-label="Secondary" className="mt-auto flex flex-col gap-1">
        <NavItem href="/notifications" label="Notifications" icon="bell" on={path.startsWith("/notifications")} motionId="nav-on-3" count={unread} {...nav} />
        <Link href="/tasks?archive=1" {...(collapsed ? tipHost : {})} className={cn(row(collapsed), "text-text-2 hover:bg-hover")}>
          <Icon name="archive" size={16} className="shrink-0" />
          <span className={collapsed ? "sr-only" : "rail-label truncate"}>Archive</span>
          {collapsed && <Tip label="Archive" />}
        </Link>
        <NavItem href="/settings" label="Settings" icon="settings" on={path.startsWith("/settings")} motionId="nav-on-2" {...nav} />
        <SignOut nav collapsed={collapsed} />
      </nav>
      {/* The whole right border is the switch; the chip in its middle is what you see. */}
      <button type="button" onClick={onToggle} aria-label={toggle} aria-expanded={!collapsed} aria-controls="sidebar" {...tipHost} className={cn("rail-edge tip-host absolute inset-y-0 -right-[5px] w-[9px]", collapsed ? "cursor-e-resize" : "cursor-w-resize")}>
        <span className="rail-chip absolute top-1/2 left-1/2 flex h-11 w-3.5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border"><Icon name={collapsed ? "right" : "left"} size={10} /></span>
        <Tip label={toggle} />
      </button>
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

export function Shell({ children, intro = false, collapsed: initial = false }: { children: React.ReactNode; intro?: boolean; collapsed?: boolean }) {
  const path = usePathname();
  const fab = hasQuickAdd(path);
  const [playing, setPlaying] = useState(intro); // read once: a later refresh of the layout must not cut the intro short
  const unread = useNotifications(true).data?.unread ?? 0;
  const [collapsed, setCollapsed] = useState(initial);
  const [moved, setMoved] = useState(false); // labels fade in after a toggle, not on page load
  const toggle = () => { document.cookie = sidebarCookie(!collapsed); setCollapsed(!collapsed); setMoved(true); };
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
      {/* display: contents, so the width variable reaches the sidebar, the page and the update banner without adding a box. */}
      <div className="contents" data-moved={moved || undefined} style={{ "--sidebar": collapsed ? "64px" : "232px" } as React.CSSProperties}>
      <Sidebar path={path} unread={unread} collapsed={collapsed} onToggle={toggle} />
      {/* Phones: the extra bottom space lets the last row scroll clear of the quick add button. */}
      <main className={cn("min-h-dvh max-md:h-dvh max-md:overflow-y-auto max-md:overscroll-none px-4 pt-0 md:ml-[var(--sidebar)] md:transition-[margin-left] md:duration-200 md:ease-out md:px-8 md:pt-0 md:pb-12", fab ? "pb-[calc(152px+env(safe-area-inset-bottom))]" : "pb-[calc(128px+env(safe-area-inset-bottom))]")}>{children}</main>
      <TabBar path={path} unread={unread} />
      {fab && <QuickAdd key={path} />}
      <UpdatePrompt />
      </div>
      <Toaster />
    </MotionConfig>
  );
}
