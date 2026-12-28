// The walls of /landing-new-5: white running into pastel red, with a breath of grain. `?bg=1` to `?bg=5` picks one.
// Each says how red it is at a place on the screen, from 0 (white) to 1 (red). Dark lettering reads on both.
import { TINTS } from './flavours';

type Paper = (w: number, h: number) => (x: number, y: number) => number;

const STOPS = TINTS.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
/** Just enough to keep the long blends from showing steps. */
const GRAIN = 0.25;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };

/** Reeded glass: upright strips along the foot, tallest at the sides, each cut at the slant of the logo. */
const reeds: Paper = (w, h) => {
  const strips = Math.max(7, Math.round(w / 84)), wide = w / strips;
  return (x, y) => {
    const n = Math.floor(x / wide), t = x / wide - n, side = Math.abs((n + 0.5) / strips - 0.5) * 2, end = side ** 3;
    return ease((y - (0.86 - 0.32 * end) * h + (t - 0.5) * wide) / ((0.62 - 0.2 * side) * h)) * (1 - 0.5 * t * (1 - end));
  };
};

/** The ring of the logo, very large, rising from below in bands. */
const horizon: Paper = (w, h) => {
  const rise = Math.min(0.32 * h, 0.17 * w), R = ((w / 2) ** 2 + rise ** 2) / (2 * rise), top = 0.68 * h, band = 0.105 * h;
  return (x, y) => {
    const deep = (R - Math.hypot(x - w / 2, y - top - R)) / band; if (deep < 0) return 0;
    const n = Math.floor(deep), t = deep - n;
    return clamp((0.42 + 0.24 * n) * (1 - 0.8 * t) + 0.1 * n);
  };
};

/** Folds at the slant of the logo, in two corners. */
const folds: Paper = (w, h) => {
  const u = Math.sqrt(w * h), fold = (d: number, reach: number, count: number) => {
    const at = (1 - d / reach) * count; if (at < 0) return 0;
    const n = Math.floor(at), t = at - n;
    return clamp((0.3 + (0.75 * n) / (count - 1)) * (1 - 0.85 * t) + 0.12 * n);
  };
  return (x, y) => Math.max(fold(x + h - y, 0.43 * u, 4), fold(w - x + y, 0.4 * u, 3));
};

/** Silk: long waves lying over each other, climbing to the right. */
const silk: Paper = (w, h) => {
  const edge = (n: number, x: number) => h * (0.8 + 0.1 * n - 0.26 * (x / w - 0.5) + 0.055 * Math.sin((x / w) * (4.2 + 0.7 * n) + n * 1.7));
  return (x, y) => {
    let red = 0;
    for (let n = 0; n < 4; n++) { const d = (y - edge(n, x)) / (0.3 * h); if (d > 0) red = clamp((0.4 + 0.22 * n) * (1 - ease(d * 1.5)) + 0.13 * n + 0.25 * (x / w) * n * 0.5); }
    return red;
  };
};

/** Light round the edge of the screen, strongest in two corners. */
const glow: Paper = (w, h) => {
  const small = Math.min(w, h), reach = 0.17 * small, round = 0.2 * small;
  return (x, y) => {
    const qx = Math.abs(x - w / 2) - w / 2 + round, qy = Math.abs(y - h / 2) - h / 2 + round;
    const inside = round - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0), corner = Math.abs(x / w - y / h);
    const t = clamp(1 - inside / (reach * (0.55 + 0.75 * (1 - Math.abs(x / w + y / h - 1)) * corner + 0.25 * corner)));
    return 0.95 * t ** 1.9;
  };
};

const PAPERS = [reeds, horizon, folds, silk, glow];

/** The wall as a picture, `k` pixels to one on the page. */
export function paper(which: number, w: number, h: number, k: number) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = w; c.height = h;
  const d = g.createImageData(w, h), px = new Uint32Array(d.data.buffer), at = (PAPERS[which - 1] ?? reeds)(w / k, h / k);
  // from no red to all of it, as one number a pixel
  const inks = Uint32Array.from({ length: 256 }, (_, i) => { const at = (i / 255) * (STOPS.length - 1), n = Math.min(Math.floor(at), STOPS.length - 2), [r, v, b] = STOPS[n].map((from, c) => Math.round(from + (STOPS[n + 1][c] - from) * (at - n))); return ((255 << 24) | (b << 16) | (v << 8) | r) >>> 0; });
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const red = at(x / k, y / k);
    px[i] = inks[red && Math.round(255 * clamp(red + (Math.random() - 0.5) * GRAIN * red * (1 - red)))];
  }
  g.putImageData(d, 0, 0); return c;
}
