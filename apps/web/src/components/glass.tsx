"use client";

/* The landing's wobbly liquid glass, for every other page. Styles: app/glass.css.
   The springs behind the edge are the landing's own (jelly-landing/lib/skin.ts). */
import dynamic from "next/dynamic";
import { useEffect, useId, useRef } from "react";
import { Skin } from "./jelly-landing/lib/skin";

/* drawn with WebGL and a large file, so it arrives after the page; until then the card shows its CSS glass */
const GlassLayer = dynamic(() => import("./liquid-glass/glass-layer"), { ssr: false });
const LOOK = { amount: 0.5, adaptive: true };

/* Put it first inside a positioned element with the class `wob`: its edge swells under the pointer and dents when pressed.
   `clear` is the frosted glass of GlassCard (liquidglass.onemorethink.dev/docs/card, MIT), cut to the wobbling edge;
   it lies a little past the edge, so a swell has glass to show. `liquid` is the CSS glass of the nav and menus.
   `most` is the largest corner radius, for things taller than one line. */
export function Glass({ tone = "clear", most }: { tone?: "clear" | "liquid"; most?: number }) {
  const svg = useRef<SVGSVGElement>(null);
  const id = useId();
  useEffect(() => {
    const skin = new Skin(svg.current!, most);
    return () => skin.destroy();
  }, [most]);
  return (
    <>
      <span className={`pane pane-${tone}`} style={most ? { clipPath: `inset(20px round ${most}px)` } : undefined} aria-hidden>
        {tone === "clear" && (
          <span data-glass-host="" className="lens" style={{ borderRadius: (most ?? 34) + 6 }}>
            {/* cards never lie behind one another, and picturing them all again for each one makes scrolling stutter */}
            <GlassLayer surface="frosted" look={LOOK} swell={false} except="canvas, .wob" />
          </span>
        )}
      </span>
      <svg ref={svg} className="goo" aria-hidden>
        <clipPath id={id}>
          <path className="edge" />
        </clipPath>
        <g clipPath={`url(#${id})`}>
          <path className="edge rim wide" />
          <path className="edge rim" />
        </g>
        <path className="glow" />
        <path className="glint" />
        <path className="glint" />
      </svg>
    </>
  );
}

/* What bends the picture behind liquid glass. Once per document. */
export function LiquidFilter() {
  return (
    <svg className="absolute h-0 w-0" aria-hidden>
      <filter id="liquid-glass" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".011 .017" numOctaves="2" seed="4" result="swell" />
        <feGaussianBlur in="swell" stdDeviation="3" result="smooth" />
        <feDisplacementMap in="SourceGraphic" in2="smooth" scale="70" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

const PRESSABLE = "a, button, [role=button], [role=tab], label";
const ROUND = /rounded-(pill|full|card|2xl|3xl|xl|\[)/;

/* Anything round that can be pressed squashes like jelly when touched or pointed at. Uses the `scale` property,
   so it adds to whatever transform the element already has. */
export function JellyTouch() {
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const squash = (el: Element, px: number, ms: number) => {
      const { width: w, height: h } = el.getBoundingClientRect();
      if (!w || !h) return;
      const x = Math.min(0.12, px / w);
      const y = Math.min(0.12, px / h);
      const at = (k: number) => `${1 + x * k} ${1 - y * k}`;
      el.animate({ scale: ["1 1", at(1), at(-0.55), at(0.3), at(-0.12), "1 1"] }, { duration: ms, easing: "ease-out" });
    };
    const find = (e: Event) => {
      const el = (e.target as Element | null)?.closest?.(PRESSABLE);
      if (still.matches || !el || el.matches(".wob, [data-glass-host], [data-glass-host] *, [role=switch], :disabled") || el.closest(".jl")) return null;
      return ROUND.test(el.getAttribute("class") ?? "") ? el : null;
    };
    const over = (e: PointerEvent) => {
      const el = e.pointerType === "mouse" ? find(e) : null;
      if (el && !el.contains(e.relatedTarget as Node | null)) squash(el, 3, 620);
    };
    const down = (e: PointerEvent) => {
      const el = find(e);
      if (el) squash(el, 6, 700);
    };
    document.addEventListener("pointerover", over, { passive: true });
    document.addEventListener("pointerdown", down, { passive: true });
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerdown", down);
    };
  }, []);
  return null;
}

/* The landing's air: a red glow at the foot and dust that leans with the mouse and the scrolling. */
const Air = dynamic(() => import("./jelly-landing/jellico/Backdrop").then((m) => m.BackdropCanvas), { ssr: false });
export function Backdrop() {
  return (
    <div aria-hidden className="air pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* glass that bends the page would read the dust back as black */}
      <div data-glass-skip>
        <Air name="motes" moving soft />
      </div>
    </div>
  );
}

/* The signed-in app's air (student, tutor, admin): large soft pools of the brand's reds on white, like a phone's wallpaper. They drift very slowly. */
export function MeshBackdrop() {
  return (
    <div aria-hidden className="mesh pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div />
    </div>
  );
}
