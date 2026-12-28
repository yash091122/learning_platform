/* The voice: a pile of shimmering characters that rises and falls with speech. The drawing is the Glyph Mound voice input's. */

import { gsap } from "@/lib/gsap";

const TIERS = [".,:;~-=+'", "()/|1?ijltfrxvnuczj", "JUYXCLQ0Zmwqpdbkhao", "*#%&8$BMW@"];
const pick = (v: number) => {
  const tier = TIERS[v < 0.12 ? 0 : v < 0.38 ? 1 : v < 0.62 ? 2 : 3];
  return tier[(Math.random() * tier.length) | 0];
};
const noise = (a: number, b: number, c: number) => {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const CW = 5;
const RH = 7.6;
const ROWS = 12;
const HIGH = 62;

/** `still` is reduced motion: the pile stands, and its characters keep still. */
export function createMound(canvas: HTMLCanvasElement, still: boolean) {
  const ctx = canvas.getContext("2d")!;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  /** 0 flat, 1 full height. */
  const mound = { env: 0 };
  const cols = Math.floor((w - 8) / CW);
  const chars: string[] = Array(cols * ROWS).fill("");
  const zero = gsap.ticker.time;
  const now = () => (still ? 0 : gsap.ticker.time - zero);
  const middle = (t: number) => w * (0.5 + 0.035 * Math.sin(t * 0.9) + 0.02 * Math.sin(t * 2.3 + 1));

  const shape = (x: number, t: number) => {
    const c = middle(t);
    const dx = Math.abs(x - c) / (w * 0.33);
    const hump = (off: number, wide: number) => Math.exp(-(((x - c - off) / (w * wide)) ** 2));
    const pile = 0.6 * (dx < 1 ? (1 - dx) ** 1.15 : 0) + 0.4 * hump(0, 0.15);
    const second = 0.3 * hump(w * 0.1 * Math.sin(t * 1.3 + 1), 0.06);
    const third = 0.22 * Math.max(0, Math.sin(t * 1.9)) * hump(-w * 0.14 * Math.sin(t * 0.7 + 2), 0.05);
    const loud = 0.7 + 0.22 * (0.5 + 0.5 * Math.sin(t * 8.3)) * (0.5 + 0.5 * Math.sin(t * 2.9 + 1)) + 0.08 * Math.sin(t * 11.3 + x * 0.035);
    return ((pile + second + third) / 1.05) * loud;
  };

  const tick = () => {
    const { env } = mound;
    const t = now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (env < 0.005) return;
    ctx.font = "500 7.8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "white";
    const c = middle(t);
    for (let ci = 0; ci < cols; ci++) {
      const x = (w - cols * CW) / 2 + (ci + 0.5) * CW;
      const high = env * HIGH * shape(x, t);
      const floor = env * Math.exp(-(((x - c) / (w * 0.33)) ** 8));
      for (let r = 0; r < ROWS; r++) {
        const up = r * RH + RH / 2;
        const d = high - up;
        const id = ci * ROWS + r;
        let lv = d > 0 ? clamp01(d / (30 * Math.max(0.45, env)) + 0.3) : -1;
        if (r === 0 && floor > 0.2) lv = Math.max(lv, 0.18 + 0.3 * floor);
        if (lv < 0) {
          // a few loose characters float just above the pile
          if (still || d < -14 || Math.abs(x - c) > w * 0.34 || noise(id, 0, Math.floor(t * 9)) > 0.1 * env) continue;
          lv = 0.05;
          ctx.globalAlpha = 0.32 * env;
        } else {
          const n = noise(ci, r, Math.floor(t * 12));
          if (r > 0 && n < 0.1 * (1 - lv)) continue;
          lv = clamp01(lv * (0.75 + 0.4 * n));
          ctx.globalAlpha = (0.22 + 0.78 * lv) * Math.min(1, env * 3);
        }
        if (!chars[id] || (!still && Math.random() < 0.32)) chars[id] = pick(lv);
        ctx.fillText(chars[id], x, h - 4 - up);
      }
    }
    // a glow: one blurred copy on top
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.7;
    ctx.filter = `blur(${3 * dpr}px)`;
    ctx.drawImage(canvas, 0, 0);
    ctx.filter = "none";
    ctx.globalCompositeOperation = "source-over";
  };
  gsap.ticker.add(tick);

  return {
    rise: (env: number, duration = 1) => gsap.to(mound, { env, duration, ease: "power2.inOut", overwrite: true }),
    /** A spot on the pile's surface, on the screen: where words leave from. */
    top(): [number, number] {
      const o = canvas.getBoundingClientRect();
      const x = middle(now()) + (Math.random() - 0.5) * w * 0.13;
      return [o.left + x, o.bottom - mound.env * HIGH * shape(x, now())];
    },
    destroy() {
      gsap.killTweensOf(mound);
      gsap.ticker.remove(tick);
    },
  };
}
