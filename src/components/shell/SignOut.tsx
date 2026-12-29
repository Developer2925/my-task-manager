"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { api } from "@/lib/client/api";
import { cn } from "@/lib/client/util";
import { Tip, tipHost } from "./Tip";

/** Sign-out button that asks first. `nav` styles it as a sidebar row, `collapsed` as an icon with a tooltip. */
export function SignOut({ nav, collapsed }: { nav?: boolean; collapsed?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try { await api("/api/auth/logout", "POST"); router.replace("/login"); router.refresh(); }
    catch { setBusy(false); toast("Could not sign out. Try again."); }
  };
  return (
    <>
      {nav
        ? <button type="button" onClick={() => setOpen(true)} {...(collapsed ? tipHost : {})} className={cn("press flex h-9 items-center rounded-control text-sm text-text-2 hover:bg-hover", collapsed ? "tip-host relative w-9 justify-center" : "w-full gap-2 px-3")}>
            <Icon name="logout" size={16} className="shrink-0" />
            <span className={collapsed ? "sr-only" : "rail-label truncate"}>Sign out</span>
            {collapsed && <Tip label="Sign out" />}
          </button>
        : <Button onClick={() => setOpen(true)}><Icon name="logout" />Sign out</Button>}
      <Dialog open={open} onClose={() => !busy && setOpen(false)} title="Sign out?">
        <p className="text-sm text-text-2">You will need to sign in with Google again to get back in.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
          <Button variant="primary" onClick={go} disabled={busy}>{busy ? "Signing out" : "Sign out"}</Button>
        </div>
      </Dialog>
    </>
  );
}
