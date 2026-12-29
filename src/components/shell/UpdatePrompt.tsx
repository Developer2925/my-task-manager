"use client";
import { useEffect } from "react";
import { Icon } from "@/components/ui/Icon";
import { applyUpdate, hideUpdateBanner, startUpdates, useUpdate } from "@/lib/client/update";

/** Runs the version checks and shows the banner while an update waits. Designed in Figma: "Update prompt". */
export function UpdatePrompt() {
  const u = useUpdate();
  useEffect(() => startUpdates(), []);
  if (u.hidden || (u.phase !== "available" && u.phase !== "updating")) return null;
  return <UpdateBannerView busy={u.phase === "updating"} onUpdate={() => void applyUpdate()} onHide={hideUpdateBanner} />;
}

export function UpdateBannerView({ busy, onUpdate, onHide }: { busy: boolean; onUpdate: () => void; onHide: () => void }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 md:bottom-6 md:left-[var(--sidebar)]">
      <div className="pointer-events-auto flex w-full max-w-[440px] items-center gap-3 rounded-control bg-ink py-3 pr-2 pl-3 text-on-ink shadow-3 max-md:max-w-[358px]">
        <span aria-hidden className="relative flex size-8 shrink-0 items-center justify-center rounded-full"><span className="absolute inset-0 rounded-full bg-on-ink opacity-[0.14]" /><Icon name="refresh" size={20} className="relative" /></span>
        <span className="flex min-w-0 flex-1 flex-col"><span className="text-sm leading-[21px] font-medium">{busy ? "Updating…" : "New version ready"}</span><span className="text-xs leading-4 opacity-[0.72]">Reload for the latest changes.</span></span>
        <button type="button" disabled={busy} onClick={() => onUpdate()} className={`press h-8 shrink-0 rounded-full bg-on-ink px-3 text-sm font-medium text-ink ${busy ? "opacity-50" : ""}`}>Update</button>
        <button type="button" aria-label="Hide until next launch" onClick={() => onHide()} className="press flex size-9 shrink-0 items-center justify-center rounded-control opacity-[0.72] hover:opacity-100 pointer-coarse:size-11"><Icon name="x" size={16} /></button>
      </div>
    </div>
  );
}
