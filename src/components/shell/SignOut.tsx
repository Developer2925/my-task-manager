"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { api } from "@/lib/client/api";

/** Sign-out button that asks first. `nav` styles it as a sidebar row. */
export function SignOut({ nav }: { nav?: boolean }) {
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
        ? <button type="button" onClick={() => setOpen(true)} className="press flex h-9 w-full items-center gap-2 rounded-control px-3 text-sm text-text-2 hover:bg-hover"><Icon name="logout" size={16} />Sign out</button>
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
