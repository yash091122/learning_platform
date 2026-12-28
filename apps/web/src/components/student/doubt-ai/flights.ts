/* Grains that carry words: they leave the agent (or the voice's mound) and land on the letters of a word, which then shows.
   The flight is the one of the Glyph Mound voice input. */

import { gsap } from "@/lib/gsap";
import { wordPoints } from "./letters";

type Grain = { x0: number; y0: number; cx: number; cy: number; x1: number; y1: number; born: number; dur: number; size: number };

/** Seconds from leaving to a word being there. */
export const FLIGHT = 0.6;

export function createFlights(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  let grains: Grain[] = [];
  let dpr = 1;
  let flying = false;

  const at = (g: Grain, t: number) => {
    const q = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
    const a = 1 - q;
    return [a * a * g.x0 + 2 * a * q * g.cx + q * q * g.x1, a * a * g.y0 + 2 * a * q * g.cy + q * q * g.y1];
  };

  const tick = () => {
    const now = gsap.ticker.time;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "white";
    grains = grains.filter((g) => (now - g.born) / g.dur < 1.5);
    for (const g of grains) {
      const t = (now - g.born) / g.dur;
      if (t < 0) continue;
      // once down, it stays a moment as a speck on its letter
      const fade = t <= 1 ? Math.min(1, t * 8) : 1 - (t - 1) / 0.5;
      const [x, y] = at(g, Math.min(1, t));
      if (t < 1) {
        const [bx, by] = at(g, Math.max(0, t - 0.05));
        ctx.globalAlpha = 0.3 * fade;
        ctx.fillRect(bx, by, g.size * 0.8, g.size * 0.8);
      }
      ctx.globalAlpha = 0.95 * fade;
      ctx.fillRect(x - g.size / 2, y - g.size / 2, g.size, g.size);
    }
    if (!grains.length) stop();
  };
  const stop = () => {
    gsap.ticker.remove(tick);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    grains = [];
    flying = false;
  };

  return {
    resize(w: number, h: number) {
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    },
    /** Sends grains from wherever `from` says (a spot on the screen) to the letters of `el`. */
    launch(el: Element, from: () => [number, number]) {
      const o = canvas.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const pts = wordPoints(el, r.width, r.height);
      const n = Math.min(110, pts.length / 2);
      for (let i = 0; i < n; i++) {
        const k = Math.floor(Math.random() * (pts.length / 2)) * 2;
        const [sx, sy] = from();
        const x0 = sx - o.left;
        const y0 = sy - o.top;
        const x1 = r.left - o.left + pts[k];
        const y1 = r.top - o.top + pts[k + 1];
        grains.push({
          x0,
          y0,
          x1,
          y1,
          cx: (x0 + x1) / 2 + (Math.random() - 0.3) * 60,
          cy: Math.min(y0, y1) - 10 - Math.random() * 50,
          born: gsap.ticker.time + Math.random() * 0.25,
          dur: 0.5 + Math.random() * 0.3,
          size: 1 + Math.random() * 0.8,
        });
      }
      if (!flying && n) {
        flying = true;
        gsap.ticker.add(tick);
      }
    },
    stop,
  };
}
