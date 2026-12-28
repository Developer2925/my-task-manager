"use client";
import { useSyncExternalStore } from "react";
import { toast } from "@/components/ui/Toast";
import { BUILD_ID, isStale, restored, shortId } from "@/lib/version";

export type UpdatePhase = "current" | "available" | "updating" | "updated";
export type UpdateState = { phase: UpdatePhase; liveId: string | null; prevId: string | null; checking: boolean; hidden: boolean };

const PREV_KEY = "tasky-prev-build";
const POLL_MS = 5 * 60_000;
const RETRY_MS = 15_000;

const INITIAL: UpdateState = { phase: "current", liveId: null, prevId: null, checking: false, hidden: false };
let state = INITIAL;
const subs = new Set<() => void>();
const set = (p: Partial<UpdateState>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };

/** One store for the banner and the Settings card, so both always agree. */
export const useUpdate = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state, () => INITIAL);

/** Asks the server which deploy is live. Quiet when offline. */
export async function checkUpdate(): Promise<void> {
  if (BUILD_ID === "dev" || state.checking) return;
  set({ checking: true });
  try {
    const r = await fetch("/api/version", { cache: "no-store" });
    const live: unknown = r.ok ? (await r.json()).id : null;
    if (isStale(BUILD_ID, live) && state.phase !== "updating") set({ phase: "available", liveId: live as string });
  } catch { /* offline: try again later */ }
  set({ checking: false });
}

/** Fetches a fresh service worker, then reloads so the new page and worker start together. */
export async function applyUpdate(): Promise<void> {
  if (state.phase === "updating") return;
  set({ phase: "updating" });
  try { localStorage.setItem(PREV_KEY, BUILD_ID); } catch { /* private mode: no "Updated" note */ }
  // The reload only fails to leave when offline. Fall back so the user can try again.
  setTimeout(() => { if (state.phase === "updating") set({ phase: "available" }); }, RETRY_MS);
  await (await navigator.serviceWorker?.getRegistration())?.update().catch(() => {});
  location.reload();
}

export const hideUpdateBanner = () => set({ hidden: true });

/** Starts the checks. Call once from the shell. Notes an update that just landed. */
export function startUpdates(): () => void {
  let prev: string | null = null;
  try { prev = localStorage.getItem(PREV_KEY); localStorage.removeItem(PREV_KEY); } catch { /* ignore */ }
  if (restored(prev, BUILD_ID)) { set({ phase: "updated", prevId: prev }); toast(`Updated to ${shortId(BUILD_ID)}`); }
  const tick = () => { if (document.visibilityState === "visible") void checkUpdate(); };
  tick();
  const t = setInterval(tick, POLL_MS);
  document.addEventListener("visibilitychange", tick);
  return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
}
