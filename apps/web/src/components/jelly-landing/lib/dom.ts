// Small questions about the page as it lies on the screen.
import type { Spot } from '../jelly/engine';
import type { Box } from '../jelly/wall';

/** This person has asked for less movement. */
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const find = (selector: string) => document.querySelector<HTMLElement>(selector);

/** The part of the page the address points at, if there is one. */
export const asked = () => document.getElementById(location.hash.slice(1));

export function boxOf(el: Element | null): Box | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
}

/** The middle of an element, and how wide whoever floats there can be. */
export function spotOf(el: Element | null): Spot | null {
  const b = boxOf(el);
  return b && { x: b.x + b.w / 2, y: b.y + b.h / 2, wide: Math.min(b.w, b.h) };
}
