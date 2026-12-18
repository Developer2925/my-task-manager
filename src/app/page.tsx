import { redirect } from "next/navigation";
import Link from "next/link";
import { env } from "@/lib/env";
import { readSession } from "@/lib/session";
import { Logo } from "@/components/ui/Logo";
import { Cursor } from "@/components/fx/Cursor";
import { ClickFX } from "@/components/fx/ClickFX";
import { Demo } from "@/components/landing/Demo";
import { GoogleG } from "@/components/landing/GoogleG";
import { HeroIn, DeviceFrame, Reveal, ScrollProgress, StickyHeader } from "@/components/landing/fx";

const ROWS = [
  ["Every Gmail calendar, edited here", "Connect several accounts. Create, move and delete events and they are saved to Google Calendar."],
  ["Pick a range, add a plan or a task", "Click a from date and a to date, then add an event or a task that spans them."],
  ["A work sheet that counts for you", "Office or not, full or half day, official leave and breaks. Hours and pay are worked out by the minute."],
  ["Tasks that land on the calendar", "Tasks from a work day get a status, a colour and an optional calendar block on the account you choose."],
] as const;

function Cta({ googleOn, className = "" }: { googleOn: boolean; className?: string }) {
  return googleOn ? (
    <a href="/api/auth/google" className={`press inline-flex h-12 items-center justify-center gap-3 rounded-control border border-[#747775] bg-white px-6 text-sm font-medium text-[#1f1f1f] dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3] ${className}`}>
      {GoogleG}
      Continue with Google
    </a>
  ) : (
    <Link href="/login" className={`press inline-flex h-12 items-center justify-center rounded-control bg-ink px-6 text-sm font-medium text-on-ink ${className}`}>
      Sign in
    </Link>
  );
}

function Brand() {
  return (
    <Logo size={28} />
  );
}

export default async function Home() {
  if (await readSession()) redirect("/today");
  const googleOn = env.googleOn;
  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-10 xl:px-40">
      <Cursor />
      <ClickFX />
      <ScrollProgress />
      <StickyHeader>
      <div className="flex items-center justify-between py-4 md:py-6">
        <Brand />
        <nav aria-label="Page" className="flex items-center gap-4 text-sm md:gap-6">
          <a href="#features" className="hidden text-text-2 hover:text-text md:inline">Features</a>
          <a href="#preview" className="hidden text-text-2 hover:text-text md:inline">Preview</a>
          <Link href="/login" className="font-medium">Sign in</Link>
          <Link href="/login" className="press hidden h-10 items-center rounded-control bg-ink px-4 font-medium text-on-ink hover:opacity-90 sm:inline-flex">Get started</Link>
        </nav>
      </div>
      </StickyHeader>

      <section className="pt-10 md:pt-20">
        <HeroIn>
        <h1 className="max-w-[860px] text-[34px] leading-[1.1] font-semibold tracking-[-0.03em] md:text-6xl md:leading-[1.06]">Your tasks, calendars and work hours in one place</h1>
        <p className="mt-4 max-w-[620px] text-text-2 md:mt-6 md:text-lg">Run several Gmail calendars from one screen, log your work days and see hours and pay as you go.</p>
        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center md:mt-8 md:gap-6">
          <Cta googleOn={googleOn} className="w-full sm:w-80" />
          <a href="#preview" className="text-sm font-medium text-text-2 hover:text-text">Try the preview below</a>
        </div>
        <p className="mt-4 max-w-[620px] text-xs text-text-3">Google sign-in only. Your tasks stay in this app, calendar changes are saved to Google Calendar.</p>
      </HeroIn>
      </section>

      <section id="preview" aria-label="Preview" className="mt-10 scroll-mt-24 md:mt-20">
        <DeviceFrame>
          <Demo />
        </DeviceFrame>
      </section>

      <section id="features" className="grid scroll-mt-6 gap-8 pt-20 pb-16 md:pt-40 md:pb-28 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-24">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-sm font-medium text-accent-text">What it does</p>
          <h2 className="mt-4 text-[26px] leading-[1.14] font-semibold tracking-[-0.03em] md:text-[32px]">One place for the work you keep juggling</h2>
        </Reveal>
        <ol className="divide-y divide-hairline">
          {ROWS.map(([h, b], i) => (
            <Reveal as="li" delay={i * 0.06} key={h} className="flex gap-5 py-5 md:gap-8 md:py-7">
              <span className="mono w-6 shrink-0 pt-0.5 text-xs text-text-3 md:w-10">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="text-base font-medium">{h}</h3>
                <p className="mt-2 max-w-[560px] text-text-2">{b}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      <Reveal as="section" className="flex flex-col gap-6 rounded-dialog bg-hover p-6 md:flex-row md:items-center md:justify-between md:p-16">
        <div>
          <h2 className="text-[26px] font-semibold tracking-[-0.03em] md:text-[32px]">Start with today</h2>
          <p className="mt-2 max-w-md text-text-2">Sign in with Google and add your first account in a minute.</p>
        </div>
        <Cta googleOn={googleOn} className="w-full md:w-80" />
      </Reveal>

      <footer className="flex flex-col gap-3 py-8 md:flex-row md:items-center md:justify-between md:py-12">
        <Brand />
        <p className="text-xs text-text-3">Google sign-in only. No password to remember.</p>
      </footer>
    </div>
  );
}
