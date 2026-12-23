"use client";

/* Animation primitives.
   GSAP: text splitting, scroll reveals, counters, line drawing, scroll parallax, confetti.
   Framer Motion: springs, pointer parallax, magnetic buttons, digit swaps. */

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { gsap, SplitText, useAnim } from "@/lib/gsap";

const finePointer = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ───────── GSAP: headline that splits into chars / words ───────── */
type TitleTag = "h1" | "h2" | "h3" | "p" | "span";
export function AnimatedTitle({
  text,
  as: Tag = "h2",
  className = "",
  id,
  delay = 0,
  by = "chars",
  onScroll = false,
}: {
  text: string;
  as?: TitleTag;
  className?: string;
  id?: string;
  delay?: number;
  by?: "chars" | "words";
  onScroll?: boolean;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  useAnim(ref, (el) => {
    gsap.set(el, { autoAlpha: 1 });
    SplitText.create(el, {
      type: "words,chars",
      mask: "words",
      autoSplit: true,
      onSplit(self) {
        gsap.set(self.masks, { paddingBottom: "0.16em", marginBottom: "-0.16em" });
        const targets = by === "chars" ? self.chars : self.words;
        return gsap.from(targets, {
          yPercent: 120,
          rotate: by === "chars" ? 12 : 4,
          autoAlpha: 0,
          duration: 1,
          ease: "expo.out",
          stagger: by === "chars" ? 0.028 : 0.08,
          delay,
          scrollTrigger: onScroll ? { trigger: el, start: "top 90%", once: true } : undefined,
        });
      },
    });
  });
  return (
    <Tag ref={ref} id={id} data-anim className={className}>
      {text}
    </Tag>
  );
}

/* ───────── GSAP: reveal on scroll (optionally staggers [data-reveal] children) ───────── */
export function Reveal({
  children,
  className = "",
  y = 60,
  delay = 0,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  y?: number;
  delay?: number;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useAnim(ref, (el) => {
    const items = el.querySelectorAll<HTMLElement>("[data-reveal]");
    const targets = items.length ? items : [el];
    if (items.length) gsap.set(el, { autoAlpha: 1 });
    gsap.fromTo(
      targets,
      { autoAlpha: 0, y, scale: 0.94, rotate: items.length ? 2 : 0, filter: "blur(10px)" },
      {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        rotate: 0,
        filter: "blur(0px)",
        duration: 1.1,
        ease: "expo.out",
        stagger: 0.12,
        delay,
        clearProps: "filter,transform",
        scrollTrigger: immediate ? undefined : { trigger: el, start: "top 88%", once: true },
      },
    );
  });
  return (
    <div ref={ref} data-anim className={className}>
      {children}
    </div>
  );
}

/* ───────── GSAP: number that counts (re-tweens when value changes) ───────── */
export function Counter({ value, duration = 1.6, grouped }: { value: number; duration?: number; grouped?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(0);
  const fmt = (n: number) => (grouped ? n.toLocaleString("en-IN") : String(n));
  useAnim(
    ref,
    (el) => {
      const node = el.firstChild; // React's own text node: update it in place
      if (!node) return;
      const obj = { v: last.current };
      gsap.to(obj, {
        v: value,
        duration,
        ease: "power4.out",
        scrollTrigger: { trigger: el, start: "top 95%", once: true },
        onUpdate: () => {
          node.nodeValue = fmt(Math.round(obj.v));
        },
        onComplete: () => {
          last.current = value;
        },
      });
      node.nodeValue = fmt(last.current);
    },
    [value],
  );
  return (
    <span ref={ref} className="tabular-nums">
      {fmt(value)}
    </span>
  );
}

/* ───────── GSAP: SVG path that draws itself ───────── */
export function DrawLine({
  d,
  viewBox,
  className = "",
  stroke,
  width = 4,
  delay = 0,
}: {
  d: string;
  viewBox: string;
  className?: string;
  stroke: string;
  width?: number;
  delay?: number;
}) {
  const ref = useRef<SVGSVGElement>(null);
  useAnim(ref as unknown as React.RefObject<HTMLElement>, (el) => {
    gsap.set(el, { autoAlpha: 1 });
    gsap.fromTo(el.querySelector("path"), { drawSVG: "0% 0%" }, {
      drawSVG: "0% 100%",
      duration: 1.6,
      ease: "power2.inOut",
      delay,
      scrollTrigger: { trigger: el, start: "top 95%", once: true },
    });
  });
  return (
    <svg ref={ref} data-anim aria-hidden viewBox={viewBox} preserveAspectRatio="none" className={className}>
      <path d={d} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ───────── GSAP: element drifts as the page scrolls ───────── */
export function ScrollFloat({ children, speed = -60, className = "" }: { children: ReactNode; speed?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useAnim(ref, (el) => {
    gsap.to(el, {
      y: speed,
      ease: "none",
      scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.8 },
    });
  });
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/* ───────── GSAP: confetti burst ───────── */
const CONFETTI = ["--color-brand", "--color-violet", "--color-butter", "--color-mint", "--color-blush", "--color-sky"];
export function burstConfetti(x: number, y: number, count = 36) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:100";
  document.body.appendChild(host);
  const bits = Array.from({ length: count }, (_, i) => {
    const b = document.createElement("i");
    b.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${6 + (i % 3) * 3}px;height:${8 + (i % 2) * 6}px;background:var(${
      CONFETTI[i % CONFETTI.length]
    });border-radius:${i % 3 ? "2px" : "50%"}`;
    host.appendChild(b);
    return b;
  });
  const tl = gsap.timeline({ onComplete: () => host.remove() });
  bits.forEach((b) => {
    const a = Math.random() * Math.PI * 2;
    const r = 80 + Math.random() * 140;
    tl.fromTo(
      b,
      { xPercent: -50, yPercent: -50, scale: 0.3 },
      { x: Math.cos(a) * r, y: Math.sin(a) * r - 60, scale: 1, rotation: gsap.utils.random(-360, 360), duration: 0.6, ease: "power3.out" },
      0,
    ).to(b, { y: "+=180", rotation: "+=180", autoAlpha: 0, duration: 1, ease: "power1.in" }, 0.45);
  });
}

/* ───────── Framer: magnetic pull toward the pointer ───────── */
export function Magnetic({ children, strength = 0.35 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const x = useSpring(0, { stiffness: 220, damping: 15, mass: 0.4 });
  const y = useSpring(0, { stiffness: 220, damping: 15, mass: 0.4 });
  return (
    <motion.span
      ref={ref}
      className="inline-block"
      style={{ x, y }}
      onPointerMove={(e) => {
        if (reduce || !finePointer() || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}

/* ───────── Framer: pointer parallax stage + layers ───────── */
const StageCtx = createContext<{ mx: MotionValue<number>; my: MotionValue<number> } | null>(null);

export function ParallaxStage({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const mx = useSpring(rawX, { stiffness: 80, damping: 18 });
  const my = useSpring(rawY, { stiffness: 80, damping: 18 });
  return (
    <StageCtx.Provider value={{ mx, my }}>
      <div
        className={className}
        onPointerMove={(e) => {
          if (reduce || !finePointer()) return;
          const r = e.currentTarget.getBoundingClientRect();
          rawX.set(((e.clientX - r.left) / r.width - 0.5) * 2);
          rawY.set(((e.clientY - r.top) / r.height - 0.5) * 2);
        }}
        onPointerLeave={() => {
          rawX.set(0);
          rawY.set(0);
        }}
      >
        {children}
      </div>
    </StageCtx.Provider>
  );
}

export function ParallaxLayer({ depth = 12, className = "", children }: { depth?: number; className?: string; children: ReactNode }) {
  const ctx = useContext(StageCtx);
  const zero = useMotionValue(0);
  const x = useTransform(ctx?.mx ?? zero, (v) => v * depth);
  const y = useTransform(ctx?.my ?? zero, (v) => v * depth);
  return (
    <motion.span aria-hidden className={className} style={{ x, y }}>
      {children}
    </motion.span>
  );
}

/* ───────── Framer: digits that slide like a flip clock ───────── */
export function RollingDigits({ value }: { value: string }) {
  return (
    <span className="inline-flex tabular-nums" aria-hidden>
      {value.split("").map((ch, i) => (
        <span key={i} className="relative inline-block h-[1em] overflow-hidden leading-none">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={ch}
              className="inline-block"
              initial={{ y: "100%", opacity: 0, filter: "blur(4px)" }}
              animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
              exit={{ y: "-100%", opacity: 0, filter: "blur(4px)" }}
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
            >
              {ch}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

/* ───────── Framer: hide-on-scroll-down helper for floating bars ───────── */
export function useHideOnScroll() {
  const hidden = useMotionValue(0);
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) < 8) return;
      hidden.set(y > lastY && y > 120 ? 1 : 0);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [hidden]);
  return hidden;
}
