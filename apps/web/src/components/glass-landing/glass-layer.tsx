"use client";

import { useEffect, useId, useRef } from "react";
import s from "./glass.module.css";

/* Original wobbly glass. The outline is a ring of damped springs that move along their own
   normals; pushing one side in makes the rest bulge out. Drop it inside a `glassHost` element. */

type Dot = { x: number; y: number; nx: number; ny: number; out: number; speed: number };

const STEP = 1 / 120;
const STIFFNESS = 170;
const DAMPING = 7;
const COUPLING = 900;
const LIMIT = 9; // px the edge may travel
const BLEED = 12; // px of spare room around the host, matches .pane
const REACH = 46; // px around the pointer

/** Evenly spaced dots around a rounded rectangle, with outward normals. */
function ring(w: number, h: number, maxRadius: number): Dot[] {
  const r = Math.min(maxRadius, w / 2, h / 2);
  const sides = [w - 2 * r, h - 2 * r, w - 2 * r, h - 2 * r];
  const centres = [[w - r, r], [w - r, h - r], [r, h - r], [r, r]];
  const arc = (Math.PI * r) / 2;
  const total = 2 * (sides[0] + sides[1]) + 4 * arc;
  const count = Math.max(28, Math.min(130, Math.round(total / 11)));
  return Array.from({ length: count }, (_, i) => {
    let d = (i / count) * total;
    let side = 0;
    while (side < 3 && d >= sides[side] + arc) d -= sides[side++] + arc;
    const [cx, cy] = centres[side];
    const turn = Math.max(0, d - sides[side]) / (r || 1);
    const angle = (side - 1) * (Math.PI / 2) + turn;
    const back = Math.max(0, sides[side] - d);
    const nx = Math.cos(angle), ny = Math.sin(angle);
    // On a straight side, step back from the corner against the direction of travel
    return { x: cx + nx * r + ny * back, y: cy + ny * r - nx * back, nx, ny, out: 0, speed: 0 };
  });
}

function advance(dots: Dot[]) {
  const n = dots.length;
  const before = dots.map((p) => p.out);
  const mean = before.reduce((a, b) => a + b, 0) / n;
  dots.forEach((p, i) => {
    const bend = before[(i + n - 1) % n] + before[(i + 1) % n] - 2 * before[i];
    p.speed += (COUPLING * bend - STIFFNESS * before[i] - 260 * mean - DAMPING * p.speed) * STEP;
    p.out = Math.max(-LIMIT, Math.min(LIMIT, p.out + p.speed * STEP));
  });
}

function outline(dots: Dot[], shift: number) {
  const at = dots.map((p) => [p.x + p.nx * p.out + shift, p.y + p.ny * p.out + shift]);
  const mid = (i: number) => {
    const a = at[i], b = at[(i + 1) % at.length];
    return `${((a[0] + b[0]) / 2).toFixed(2)} ${((a[1] + b[1]) / 2).toFixed(2)}`;
  };
  return `M${mid(at.length - 1)}${at.map((p, i) => `Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${mid(i)}`).join("")}Z`;
}

export function GlassLayer({ tone = "clear", radius = 999 }: { tone?: "clear" | "peach"; radius?: number }) {
  const pane = useRef<HTMLSpanElement>(null);
  const art = useRef<SVGSVGElement>(null);
  const id = useId();

  useEffect(() => {
    const host = pane.current?.parentElement;
    if (!host || !pane.current || !art.current) return;
    const glass = pane.current;
    const paths = [...art.current.querySelectorAll("path")];
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let dots: Dot[] = [];
    let frame = 0, last = 0, debt = 0;
    let previous: { x: number; y: number } | null = null;

    const paint = () => {
      glass.style.clipPath = `path("${outline(dots, BLEED)}")`;
      const d = outline(dots, 0);
      for (const p of paths) p.setAttribute("d", d);
      const sway = (axis: "nx" | "ny") => (dots.reduce((sum, p) => sum + p.out * p[axis], 0) / dots.length) * 1.6;
      host.style.setProperty("--sway", `${sway("nx").toFixed(2)}px ${sway("ny").toFixed(2)}px`);
    };
    const measure = () => {
      dots = ring(host.offsetWidth, host.offsetHeight, radius);
      paint();
    };
    const tick = (now: number) => {
      debt += Math.min((now - last) / 1000, 0.05);
      last = now;
      for (; debt >= STEP; debt -= STEP) advance(dots);
      const moving = dots.some((p) => Math.abs(p.out) > 0.05 || Math.abs(p.speed) > 0.8);
      if (!moving) for (const p of dots) p.out = p.speed = 0;
      paint();
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const push = (x: number, y: number, force: (p: Dot) => number) => {
      if (still.matches) return;
      for (const p of dots) {
        const near = Math.exp(-((p.x - x) ** 2 + (p.y - y) ** 2) / (2 * REACH ** 2));
        p.speed += force(p) * near;
      }
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const at = (e: PointerEvent) => {
      const box = host.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const move = (e: PointerEvent) => {
      const p = at(e);
      if (previous) {
        const clamp = (v: number) => Math.max(-14, Math.min(14, v));
        const dx = clamp(p.x - previous.x), dy = clamp(p.y - previous.y);
        push(p.x, p.y, (dot) => (dx * dot.nx + dy * dot.ny) * 9 + Math.abs(dx) * dot.ny * 2.5);
      }
      previous = p;
    };
    const press = (e: PointerEvent) => {
      const p = at(e);
      push(p.x, p.y, () => -150);
    };
    const leave = () => { previous = null; };

    const watcher = new ResizeObserver(measure);
    watcher.observe(host);
    measure();
    push(host.offsetWidth * 0.25, 0, () => 90); // one soft hello wobble
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerdown", press);
    host.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerdown", press);
      host.removeEventListener("pointerleave", leave);
    };
  }, [radius]);

  return (
    <>
      <span ref={pane} aria-hidden="true" data-glass className={`${s.pane} ${s[tone]}`} />
      <svg ref={art} aria-hidden="true" className={`${s.art} ${s[tone]}`}>
        <defs>
          <clipPath id={`${id}-in`}><path /></clipPath>
          <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="white" stopOpacity="0.75" />
            <stop offset="0.45" stopColor="white" stopOpacity="0.08" />
            <stop offset="1" stopColor="white" stopOpacity="0.28" />
          </linearGradient>
        </defs>
        <path fill={`url(#${id}-sheen)`} />
        <g clipPath={`url(#${id}-in)`} fill="none">
          <path className={s.rim} />
          <path className={s.shine} />
        </g>
        <path className={s.edge} />
      </svg>
    </>
  );
}
