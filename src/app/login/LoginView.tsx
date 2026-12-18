"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion } from "motion/react";
import { Logo } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { Cursor } from "@/components/fx/Cursor";
import { ClickFX } from "@/components/fx/ClickFX";
import { api } from "@/lib/client/api";
import { GoogleG as G } from "@/components/landing/GoogleG";




export function LoginView({ googleOn, devLogin, error }: { googleOn: boolean; devLogin: boolean; error: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [devErr, setDevErr] = useState<string | null>(null);
  async function dev() {
    setBusy(true);
    try {
      await api("/api/auth/dev", "POST");
      router.replace("/today");
      router.refresh();
    } catch (e) {
      setDevErr((e as Error).message);
      setBusy(false);
    }
  }
  const msg = error ?? devErr;
  return (
    <main className="grid min-h-dvh lg:grid-cols-[600px_minmax(0,1fr)]">
      <Cursor />
      <ClickFX />
      <section className="flex min-h-dvh flex-col justify-between px-6 pt-16 pb-10 sm:px-16 lg:px-24 lg:py-16">
        <Logo size={32} />
        <motion.div className="max-w-md" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}>
          <h1 className="text-[30px] leading-[1.12] font-semibold tracking-[-0.02em] lg:text-[36px]">Your tasks, calendars and work hours in one place</h1>
          <p className="mt-4 text-text-2">Sign in with Google. You can connect more Gmail accounts once you are in.</p>
          <div className="relative mt-6 h-52 overflow-hidden rounded-t-dialog bg-hover lg:hidden" aria-hidden>
            <div className="absolute top-6 left-1/2 w-44 -translate-x-1/2 overflow-hidden rounded-t-card bg-surface shadow-3">
              <Image src="/preview-mobile-light.jpg" alt="" width={692} height={1498} priority className="pv-light block h-auto w-full" />
              <Image src="/preview-mobile-dark.jpg" alt="" priority width={692} height={1498} className="pv-dark h-auto w-full" />
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-3">
            {googleOn && (
              <a
                href="/api/auth/google"
                className="press inline-flex h-12 w-full items-center justify-center gap-3 rounded-control border border-[#747775] bg-white px-6 text-sm font-medium text-[#1f1f1f] lg:w-80 dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3]"
              >
                {G}
                Continue with Google
              </a>
            )}
            {!googleOn && !devLogin && <p className="text-sm text-text-2">Google sign-in is not set up on this server yet.</p>}
            {devLogin && (
              <Button variant="secondary" className="h-12 lg:w-80" onClick={dev} disabled={busy}>
                Continue as the local dev user
              </Button>
            )}
            {msg && (
              <p role="alert" className="flex items-start gap-2 text-sm text-accent-text">
                <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
                {msg}
              </p>
            )}
          </div>
          <p className="mt-6 text-xs text-text-3">Calendar changes you make here are saved to Google Calendar. Your tasks stay in this app.</p>
        </motion.div>
        <p className="hidden text-xs text-text-3 lg:block">Google sign-in only. No password to remember.</p>
      </section>
      <aside className="hidden p-6 lg:block">
        <div className="relative h-full overflow-hidden rounded-dialog bg-hover">
          <div className="absolute top-[12%] left-[8%] w-[860px] overflow-hidden rounded-tl-dialog bg-surface shadow-3">
            <Image src="/preview-light.jpg" alt="The Work page: hours per day, this month against last month, pay and a day panel with places visited" width={1211} height={908} priority className="pv-light block h-auto w-full" />
            <Image src="/preview-dark.jpg" alt="" aria-hidden width={1211} height={908} priority className="pv-dark h-auto w-full" />
          </div>
        </div>
      </aside>
    </main>
  );
}
