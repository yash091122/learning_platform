"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { useGSAP } from "@gsap/react";
import type { RefObject } from "react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, DrawSVGPlugin);
  gsap.defaults({ ease: "power3.out", duration: 0.9 });
}

export { gsap, ScrollTrigger, SplitText, useGSAP };

/** Split text into masked words + chars, with room so descenders (g, p, y) are not clipped. */
export function splitChars(target: Element | Element[] | string) {
  const split = SplitText.create(target, { type: "words,chars", mask: "words" });
  gsap.set(split.masks, { paddingBottom: "0.16em", marginBottom: "-0.16em" });
  return split;
}

/**
 * Runs a GSAP build inside a scoped context that respects reduced motion.
 * Elements marked [data-anim] start hidden in CSS (no flash before hydration);
 * under reduced motion they are simply shown.
 */
export function useAnim(
  scope: RefObject<HTMLElement | null>,
  build: (el: HTMLElement) => void,
  dependencies: unknown[] = [],
) {
  useGSAP(
    () => {
      const el = scope.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(
        { ok: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
        (ctx) => {
          if (ctx.conditions?.reduce) {
            const hidden = [el, ...el.querySelectorAll("[data-anim]")].filter((n) => n.hasAttribute("data-anim"));
            gsap.set(hidden, { autoAlpha: 1 });
            return;
          }
          build(el);
        },
      );
      return () => mm.revert();
    },
    { scope, dependencies },
  );
}
