"use client";
import { useEffect, useRef } from "react";
import { animate } from "motion/react";
import { INTRO_COOKIE, flight } from "@/lib/intro";

const HIDE = "inset(-20% 100% -40% -5%)";
const SHOW = "inset(-20% -5% -40% -5%)";
// Seconds. Matches the Figma frame "After sign-in / Desktop".
const T = { ring: 0.5, dotAt: 0.35, dotDur: 0.3, writeAt: 0.5, writeEnd: 1.3, flyAt: 1.45, flyDur: 0.55, revealAt: 1.55, handoffAt: 1.95, end: 2.15 };

/** Plays once after a fresh sign-in: the ring is drawn, the dot drops in, the name is written, then the lockup flies to the sidebar logo while the page fades in. */
export function Intro({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!;
    const q = (s: string) => el.querySelector<HTMLElement>(s)!;
    const html = document.documentElement;
    document.cookie = `${INTRO_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0`; // a refresh never replays it
    let ended = false;
    const timers: number[] = [];
    const anims: { stop: () => void }[] = [];
    const cancel = () => {
      timers.forEach(clearTimeout);
      anims.forEach((a) => a.stop());
      delete html.dataset.intro;
    };
    const end = () => {
      if (ended) return;
      ended = true;
      cancel();
      onDone();
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return end();

    const fly = q("[data-fly]"), group = q("[data-group]"), word = q("[data-word]");
    const g = fly.getBoundingClientRect(); // measured before any transform
    const target = [...document.querySelectorAll<HTMLElement>("[data-brand]")].find((n) => n.getClientRects().length);
    const f = flight(g, target ? target.getBoundingClientRect() : null);
    const half = word.offsetWidth / 2;
    html.dataset.intro = "1";

    const at = (s: number, fn: () => void) => timers.push(window.setTimeout(fn, s * 1000));
    const go = (a: { stop: () => void }) => anims.push(a);
    go(animate(q("[data-ring]"), { strokeDashoffset: [1, 0] }, { duration: T.ring, ease: "easeInOut" }));
    go(animate(q("[data-dot]"), { opacity: [0, 1], transform: ["translateY(-17px)", "translateY(0px)"] }, { delay: T.dotAt, duration: T.dotDur, ease: [0.34, 1.56, 0.64, 1] }));
    const times = [0, T.writeAt / T.writeEnd, 1];
    go(animate(word, { clipPath: [HIDE, HIDE, SHOW] }, { duration: T.writeEnd, times, ease: ["linear", "easeInOut"] }));
    go(animate(group, { x: [half, half, 0] }, { duration: T.writeEnd, times, ease: ["linear", "easeInOut"] }));
    go(animate(fly, { x: f.x, y: f.y, scale: f.scale }, { delay: T.flyAt, duration: T.flyDur, ease: "easeInOut" }));
    go(animate(q("[data-bg]"), { opacity: [1, 0] }, { delay: T.flyAt, duration: 0.5, ease: "easeOut" }));
    go(animate(fly, { opacity: [1, 0] }, { delay: f.fade ? T.flyAt + 0.3 : T.handoffAt, duration: 0.15, ease: "linear" }));
    at(T.revealAt, () => (html.dataset.intro = "reveal"));
    at(T.handoffAt, () => (html.dataset.intro = "handoff")); // the real logo fades in as the lockup fades out
    at(T.end, end);

    const skip = () => end();
    addEventListener("pointerdown", skip, { once: true });
    addEventListener("keydown", skip, { once: true });
    return () => {
      removeEventListener("pointerdown", skip);
      removeEventListener("keydown", skip);
      cancel(); // unmount or a strict-mode re-run: stop quietly, the next run starts clean
    };
  }, [onDone]);

  return (
    <div ref={root} aria-hidden className="intro-guard fixed inset-0 z-[200]">
      <div data-bg className="absolute inset-0 bg-page" />
      <div className="absolute inset-0 grid place-items-center">
        <div data-fly style={{ fontSize: "clamp(40px, 5.4vw, 78px)" }}>
          <div data-group className="flex items-center text-text" style={{ gap: "0.3em" }}>
            <svg viewBox="0 0 100 100" fill="none" style={{ width: "2.05em", height: "2.05em" }}>
              <path data-ring d="M73.2 43.8A24 24 0 1 1 56.2 26.8" stroke="currentColor" strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1} />
              <circle data-dot cx="67" cy="33" r="5.5" fill="var(--accent)" opacity={0} />
            </svg>
            <span data-word className="brand" style={{ clipPath: HIDE }}>tasky</span>
          </div>
        </div>
      </div>
    </div>
  );
}
