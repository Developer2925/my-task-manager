"use client";
import { useCallback, useRef } from "react";
import { motion, MotionConfig, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/client/util";
import { useMedia } from "@/lib/client/useMedia";

const EASE = [0.23, 1, 0.32, 1] as const;

/** Thin accent line at the top that fills as the page scrolls. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const x = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.4 });
  return <motion.div aria-hidden style={{ scaleX: x }} className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-accent" />;
}

/** Sticky header: transparent at the top, blurred surface once the page moves. */
export function StickyHeader({ children }: { children: React.ReactNode }) {
  const { scrollY } = useScroll();
  const [stuck, setStuck] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setStuck(y > 8));
  return (
    <header className={cn("sticky top-0 z-40 w-full transition-[background-color] duration-200", stuck ? "bg-glass backdrop-blur-xl" : "bg-transparent")}>
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 xl:px-40">{children}</div>
    </header>
  );
}

/** Fades and lifts its children in once, when they scroll into view. */
export function Reveal({ children, delay = 0, className, as = "div" }: { children: React.ReactNode; delay?: number; className?: string; as?: "div" | "li" | "section" }) {
  const M = motion[as];
  return (
    <M className={className} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -10% 0px" }} transition={{ duration: 0.5, ease: EASE, delay }}>
      {children}
    </M>
  );
}

/** Hero entrance: runs on load, children stagger in. */
export function HeroIn({ children, className }: { children: React.ReactNode[]; className?: string }) {
  return (
    <motion.div className={className} initial="out" animate="in" variants={{ in: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } } }}>
      {children.map((c, i) => (
        <motion.div key={i} variants={{ out: { opacity: 0, y: 14 }, in: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } }}>
          {c}
        </motion.div>
      ))}
    </motion.div>
  );
}

/** Scales a fixed-size child down to the width of its parent (never up). Hidden until measured. */
function Fit({ w, h, children }: { w: number; h: number; children: React.ReactNode }) {
  const [s, setS] = useState<number | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const ro = new ResizeObserver(() => setS(Math.min(1, el.clientWidth / w)));
    ro.observe(el);
  }, [w]);
  return (
    <div ref={ref} className="w-full" style={{ height: h * (s ?? 1), visibility: s === null ? "hidden" : "visible" }}>
      <div style={{ width: w, height: h, transform: `scale(${s ?? 1})`, transformOrigin: "0 0" }}>{children}</div>
    </div>
  );
}

/** The MacBook from the Figma frame: 1240 x 741 with a 1120 x 721 lid, a 16:10 1080 x 675 screen (MacBook Air 13 in) and a flared 20 px base. */
function MacBook({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative" style={{ width: 1240, height: 741 }}>
      <div className="absolute top-0 left-[60px] h-[721px] w-[1120px] rounded-t-[24px] bg-[#161410] shadow-3">
        <span aria-hidden className="absolute top-[7px] left-[557px] size-1.5 rounded-full bg-[#33302a]" />
        <div className="absolute top-5 left-5 h-[675px] w-[1080px] overflow-hidden rounded-[16px] bg-surface">{children}</div>
      </div>
      {/* Base seen from slightly above: the deck runs wider than the lid and flares toward the viewer. */}
      <div aria-hidden className="absolute top-[721px] left-0 h-5 w-[1240px] drop-shadow-[0_10px_14px_hsla(34,20%,10%,.22)]">
        <div className="h-full w-full bg-[linear-gradient(#e6e4de_0,#d2d0c9_55%,#aaa79f_56%,#bdbab3_100%)] [clip-path:polygon(40px_0,1200px_0,1240px_62%,1232px_100%,8px_100%,0_62%)]" />
        <span className="absolute top-0 left-[540px] h-1.5 w-40 rounded-b-md bg-[#a8a59e]" />
      </div>
    </div>
  );
}

/** The laptop on its own, scaled to its container. For screens without the scroll tilt. */
export function Laptop({ children }: { children: React.ReactNode }) {
  return <Fit w={1240} h={741}><MacBook>{children}</MacBook></Fit>;
}

/**
 * Device around the demo. md and up: the Figma MacBook, scaled to fit, its lid opening as it scrolls into view.
 * Below md: an iPhone with a fixed-height screen that scrolls inside, so the demo keeps its real size.
 */
export function DeviceFrame({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const wide = useMedia("(min-width: 768px)");
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.3"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [reduce || !wide ? 0 : 22, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [reduce ? 1 : 0.94, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [reduce ? 0 : 40, 0]);
  return (
    <MotionConfig reducedMotion="user">
      <div ref={ref} className="md:[perspective:1600px]">
        <motion.div style={{ rotateX, scale, y, transformOrigin: "50% 100%" }} className="mx-auto max-w-[335px] md:max-w-[1240px]">
          {wide ? (
            <Fit w={1240} h={741}><MacBook>{children}</MacBook></Fit>
          ) : (
            <div className="relative mx-auto rounded-[46px] bg-[#161410] p-2.5 shadow-3">
              <span aria-hidden className="absolute top-5 left-1/2 z-10 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
              <span aria-hidden className="pointer-events-none absolute bottom-[18px] left-1/2 z-10 h-1 w-28 -translate-x-1/2 rounded-full bg-text/35" />
              <div className="overflow-hidden rounded-[36px] bg-surface">
                <div aria-hidden className="flex items-center justify-between px-7 pt-3.5 pb-2 text-sm font-medium">
                  <span>9:41</span>
                  <span className="flex items-center gap-0.5"><span className="h-[11px] w-[22px] rounded-[3.5px] bg-text" /><span className="h-1 w-0.5 rounded-sm bg-text/40" /></span>
                </div>
                <div className="no-scrollbar h-[560px] overflow-y-auto overscroll-contain">{children}</div>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </MotionConfig>
  );
}
