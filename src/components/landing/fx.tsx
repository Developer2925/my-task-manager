"use client";
import { useRef } from "react";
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
    <header className={cn("sticky top-0 z-40 -mx-5 px-5 transition-[background-color,box-shadow] duration-200 md:-mx-10 md:px-10 xl:-mx-40 xl:px-40", stuck ? "bg-glass shadow-1 backdrop-blur-xl" : "bg-transparent")}>
      {children}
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

/**
 * Device around the demo. md and up: a MacBook whose lid opens as it scrolls into view.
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
          <div className="relative mx-auto rounded-[46px] bg-[#161410] p-2.5 shadow-3 md:max-w-[1120px] md:rounded-t-[22px] md:rounded-b-md md:px-5 md:pt-[18px] md:pb-[22px]">
            <span aria-hidden className="absolute top-[6px] left-1/2 hidden size-1.5 -translate-x-1/2 rounded-full bg-[#33302a] md:block" />
            <span aria-hidden className="absolute top-5 left-1/2 z-10 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black md:hidden" />
            <span aria-hidden className="pointer-events-none absolute bottom-[18px] left-1/2 z-10 h-1 w-28 -translate-x-1/2 rounded-full bg-text/35 md:hidden" />
            <div className="overflow-hidden rounded-[36px] bg-surface md:rounded-none md:bg-transparent">
              <div aria-hidden className="flex items-center justify-between px-7 pt-3.5 pb-2 text-sm font-medium md:hidden">
                <span>9:41</span>
                <span className="flex items-center gap-0.5"><span className="h-[11px] w-[22px] rounded-[3.5px] bg-text" /><span className="h-1 w-0.5 rounded-sm bg-text/40" /></span>
              </div>
              <div className="no-scrollbar h-[560px] overflow-y-auto overscroll-contain md:h-auto md:overflow-visible">{children}</div>
            </div>
          </div>
          <div aria-hidden className="relative hidden h-3.5 rounded-t-sm rounded-b-[14px] bg-[linear-gradient(#dbd9d3,#b8b5ae)] md:block">
            <span className="absolute top-0 left-1/2 h-1.5 w-40 -translate-x-1/2 rounded-b-md bg-[#a8a59e]" />
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
