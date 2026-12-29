/** Desktop sidebar: open or collapsed, remembered in a cookie so the server renders the right width. */
export const SIDEBAR_COOKIE = "sidebar";
export const sidebarCollapsed = (v: string | undefined): boolean => v === "closed";
export const sidebarCookie = (collapsed: boolean) => `${SIDEBAR_COOKIE}=${collapsed ? "closed" : "open"}; path=/; max-age=31536000; samesite=lax`;

/** Once one tooltip has had time to show, the next opens at once. `set(true)` after `ms` on an item, `set(false)` after `ms` off all of them. */
export function createWarmth(set: (warm: boolean) => void, ms = 300) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let warm = false;
  const want = (next: boolean) => {
    clearTimeout(timer);
    if (next !== warm) timer = setTimeout(() => set((warm = next)), ms);
  };
  return { enter: () => want(true), leave: () => want(false) };
}
