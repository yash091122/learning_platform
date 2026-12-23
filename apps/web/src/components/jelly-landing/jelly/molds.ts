// Molds: what Jellico can become. Each is a few smooth solids, about 2 units tall and
// facing the viewer (+z). bake.ts melts them together and fits them to his size.
export type V3 = [number, number, number];
export type V2 = [number, number];

interface Base { rot?: V3; cut?: boolean; k?: number }
export type Part = Base & (
  | { t: 'ball'; p: V3; r: number; seams?: boolean }
  | { t: 'egg'; p: V3; s: V3 }
  | { t: 'box'; p: V3; s: V3; e?: number }
  | { t: 'rod'; a: V3; b: V3; r: number; r2?: number }
  | { t: 'ring'; p: V3; r: number; w: number }
  | { t: 'disc'; p: V3; r: number; h: number; e?: number }
  | { t: 'poly'; pts: V2[]; h: number; e?: number; z?: number; p?: V3 }
);

/** How the shape moves while it works. */
export type Work = 'hop' | 'scan' | 'scribble' | 'spin' | 'rock' | 'pump';

export interface Mold {
  parts?: Part[];
  /** Any letter, symbol or emoji, cast as a puffy candy. */
  glyph?: string;
  work?: Work;
  /** Face position [x, y, half the gap between the eyes]. Found automatically when left out. */
  face?: V3;
}

const P = (x: number, y: number, z = 0): V3 => [x, y, z];
/** A run of rods through the points. */
const line = (r: number, ...pts: V2[]): Part[] =>
  pts.slice(1).map((b, i) => ({ t: 'rod', a: P(...pts[i]), b: P(...b), r, k: 0.04 }));
const around = (n: number, f: (c: number, s: number, i: number) => Part): Part[] =>
  Array.from({ length: n }, (_, i) => f(Math.cos((i / n) * 2 * Math.PI), Math.sin((i / n) * 2 * Math.PI), i));
/** Lean a whole shape to one side. */
const tilt = (deg: number, parts: Part[]): Part[] => {
  const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180), on = <T extends V2 | V3>(v: T): T => [v[0] * c - v[1] * s, v[0] * s + v[1] * c, ...v.slice(2)] as T;
  return parts.map((p) => (p.t === 'rod' ? { ...p, a: on(p.a), b: on(p.b) } : p.t === 'poly' ? { ...p, pts: p.pts.map(on) } : { ...p, p: on(p.p), rot: [p.rot?.[0] ?? 0, p.rot?.[1] ?? 0, (p.rot?.[2] ?? 0) + deg] as V3 }));
};
const heart: V2[] = Array.from({ length: 40 }, (_, i) => {
  const a = (i / 40) * 2 * Math.PI;
  return [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15];
});
const star: V2[] = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * 2 * Math.PI, r = i % 2 ? 0.5 : 1;
  return [Math.sin(a) * r, Math.cos(a) * r];
});

export const MOLDS: Record<string, Mold> = {
  ball: {},
  magnifier: {
    work: 'scan', face: [-0.2, 0.42, 0.27],
    parts: [
      { t: 'ring', p: P(-0.2, 0.36), r: 0.62, w: 0.17 },
      { t: 'disc', p: P(-0.2, 0.36), r: 0.6, h: 0.15, e: 0.12, k: 0.1 },
      { t: 'rod', a: P(0.3, -0.18), b: P(0.8, -0.82), r: 0.15, r2: 0.2 },
    ],
  },
  pencil: {
    work: 'scribble',
    parts: [
      { t: 'rod', a: P(0.34, 0.86), b: P(-0.2, -0.38), r: 0.3, k: 0.04 },
      { t: 'rod', a: P(-0.2, -0.38), b: P(-0.52, -1.12), r: 0.3, r2: 0.05, k: 0.06 },
      { t: 'ring', p: P(0.26, 0.67), r: 0.3, w: 0.055, rot: [90, 0, -23.5], cut: true, k: 0.04 },
      { t: 'ring', p: P(-0.2, -0.38), r: 0.31, w: 0.04, rot: [90, 0, -23.5], cut: true, k: 0.04 },
    ],
  },
  code: {
    work: 'pump', face: [0, 0.06, 0.2],
    parts: [
      ...line(0.17, [-0.62, 0.62], [-1.12, 0.02], [-0.62, -0.6]),
      ...line(0.17, [0.62, 0.62], [1.12, 0.02], [0.62, -0.6]),
      { t: 'egg', p: P(0, 0), s: [0.5, 0.56, 0.34], k: 0.2 },
    ],
  },
  pin: {
    work: 'hop', face: [0, 0.42, 0.24],
    parts: [
      { t: 'ball', p: P(0, 0.4), r: 0.66 },
      { t: 'rod', a: P(0, 0.22), b: P(0, -1.12), r: 0.5, r2: 0.04, k: 0.12 },
    ],
  },
  coin: {
    work: 'spin', face: [0, 0.04, 0.24],
    parts: [
      { t: 'disc', p: P(0, 0), r: 0.94, h: 0.22, e: 0.1 },
      { t: 'ring', p: P(0, 0, 0.24), r: 0.7, w: 0.065, cut: true, k: 0.06 },
      { t: 'ring', p: P(0, 0, -0.24), r: 0.7, w: 0.065, cut: true, k: 0.06 },
    ],
  },
  book: {
    work: 'rock', face: [0, 0.16, 0.36],
    parts: [
      { t: 'box', p: P(-0.52, 0, 0.1), s: [0.54, 0.68, 0.17], e: 0.1, rot: [0, 22, 0], k: 0.05 },
      { t: 'box', p: P(0.52, 0, 0.1), s: [0.54, 0.68, 0.17], e: 0.1, rot: [0, -22, 0], k: 0.05 },
      { t: 'rod', a: P(0, 0.6, 0.15), b: P(0, -0.6, 0.15), r: 0.07, cut: true, k: 0.08 },
    ],
  },
  heart: { work: 'pump', face: [0, 0.18, 0.24], parts: [{ t: 'poly', pts: heart, h: 0.34, e: 0.3 }] },
  bulb: {
    work: 'pump', face: [0, 0.44, 0.22],
    parts: [
      { t: 'ball', p: P(0, 0.38), r: 0.68 },
      { t: 'rod', a: P(0, 0), b: P(0, -0.5), r: 0.38, r2: 0.32, k: 0.2 },
      { t: 'ring', p: P(0, -0.52), r: 0.31, w: 0.1, rot: [90, 0, 0], k: 0.03 },
      { t: 'ring', p: P(0, -0.74), r: 0.28, w: 0.1, rot: [90, 0, 0], k: 0.03 },
      { t: 'ball', p: P(0, -0.9), r: 0.2, k: 0.06 },
    ],
  },
  clock: {
    work: 'rock', face: [0, 0.1, 0.22],
    parts: [
      { t: 'disc', p: P(0, 0), r: 0.76, h: 0.28, e: 0.14 },
      { t: 'ring', p: P(0, 0, 0.3), r: 0.6, w: 0.06, cut: true, k: 0.05 },
      { t: 'egg', p: P(-0.52, 0.82), s: [0.3, 0.22, 0.24], rot: [0, 0, 34], k: 0.05 },
      { t: 'egg', p: P(0.52, 0.82), s: [0.3, 0.22, 0.24], rot: [0, 0, -34], k: 0.05 },
      { t: 'rod', a: P(-0.42, -0.6), b: P(-0.62, -0.92), r: 0.12, k: 0.06 },
      { t: 'rod', a: P(0.42, -0.6), b: P(0.62, -0.92), r: 0.12, k: 0.06 },
    ],
  },
  chart: {
    work: 'pump', face: [0.74, 0.5, 0.13],
    parts: [
      { t: 'box', p: P(-0.74, -0.52), s: [0.27, 0.4, 0.27], e: 0.12, k: 0.02 },
      { t: 'box', p: P(0, -0.24), s: [0.27, 0.68, 0.27], e: 0.12, k: 0.02 },
      { t: 'box', p: P(0.74, 0.08), s: [0.27, 1, 0.27], e: 0.12, k: 0.02 },
      { t: 'box', p: P(0, -0.86), s: [1.06, 0.1, 0.3], e: 0.09, k: 0.06 },
    ],
  },
  shield: {
    work: 'rock', face: [0, 0.2, 0.25],
    parts: [
      { t: 'poly', h: 0.27, e: 0.2, pts: [[0, 1.02], [0.36, 0.84], [0.84, 0.76], [0.82, 0.1], [0.62, -0.48], [0, -1.02], [-0.62, -0.48], [-0.82, 0.1], [-0.84, 0.76], [-0.36, 0.84]] },
    ],
  },
  brush: {
    work: 'scribble', face: [0.2, 0.28, 0.12],
    parts: [
      { t: 'rod', a: P(0.62, 1.06), b: P(0.02, -0.12), r: 0.13, r2: 0.24, k: 0.04 },
      { t: 'egg', p: P(-0.22, -0.56), s: [0.3, 0.54, 0.28], rot: [0, 0, -27], k: 0.06 },
      { t: 'ring', p: P(-0.02, -0.17), r: 0.24, w: 0.045, rot: [90, 0, -27], cut: true, k: 0.04 },
    ],
  },
  chat: {
    work: 'pump', face: [0, 0.2, 0.28],
    parts: [
      { t: 'box', p: P(0, 0.18), s: [0.98, 0.66, 0.3], e: 0.28 },
      { t: 'rod', a: P(-0.44, -0.3), b: P(-0.62, -0.86), r: 0.26, r2: 0.05, k: 0.1 },
    ],
  },
  rocket: {
    work: 'hop', face: [0, 0.34, 0.16],
    parts: [
      { t: 'egg', p: P(0, 0.16), s: [0.46, 1.02, 0.46] },
      { t: 'poly', h: 0.1, e: 0.06, k: 0.08, pts: [[0.3, -0.14], [0.84, -0.6], [0.84, -0.96], [0.28, -0.66], [-0.28, -0.66], [-0.84, -0.96], [-0.84, -0.6], [-0.3, -0.14]] },
      { t: 'rod', a: P(0, -0.7), b: P(0, -0.92), r: 0.26, r2: 0.3, k: 0.05 },
      { t: 'ball', p: P(0, -1.24), r: 0.2, cut: true, k: 0.08 },
    ],
  },
  gear: {
    work: 'spin', face: [0, 0.02, 0.25],
    parts: [
      { t: 'disc', p: P(0, 0), r: 0.72, h: 0.25, e: 0.1 },
      ...around(8, (c, s, i) => ({ t: 'box', p: P(c * 0.8, s * 0.8), s: [0.24, 0.17, 0.22], e: 0.08, rot: [0, 0, i * 45], k: 0.06 })),
    ],
  },
  wrench: {
    work: 'scribble', face: [0.44, 0.52, 0.17],
    parts: [
      { t: 'rod', a: P(-0.6, -0.7), b: P(0.3, 0.34), r: 0.2, k: 0.05 },
      { t: 'disc', p: P(0.44, 0.5), r: 0.5, h: 0.22, e: 0.12, k: 0.12 },
      { t: 'box', p: P(0.78, 0.9), s: [0.17, 0.36, 0.5], e: 0.05, rot: [0, 0, -41], cut: true, k: 0.06 },
      { t: 'ball', p: P(-0.64, -0.75), r: 0.3, k: 0.08 },
    ],
  },
  music: {
    work: 'rock', face: [-0.02, 0.72, 0.2],
    parts: [
      { t: 'egg', p: P(-0.62, -0.68), s: [0.36, 0.28, 0.28], rot: [0, 0, 20] },
      { t: 'egg', p: P(0.5, -0.5), s: [0.36, 0.28, 0.28], rot: [0, 0, 20] },
      { t: 'rod', a: P(-0.34, -0.6), b: P(-0.34, 0.7), r: 0.11, k: 0.05 },
      { t: 'rod', a: P(0.78, -0.42), b: P(0.78, 0.86), r: 0.11, k: 0.05 },
      { t: 'rod', a: P(-0.34, 0.66), b: P(0.78, 0.86), r: 0.22, k: 0.05 },
    ],
  },
  camera: {
    work: 'scan', face: [0, 0, 0.17],
    parts: [
      { t: 'box', p: P(0, -0.06), s: [1.02, 0.64, 0.3], e: 0.16 },
      { t: 'box', p: P(-0.1, 0.62), s: [0.34, 0.2, 0.24], e: 0.1, k: 0.08 },
      { t: 'disc', p: P(0, -0.08, 0.3), r: 0.45, h: 0.22, e: 0.1, k: 0.05 },
      { t: 'ball', p: P(0.74, 0.62), r: 0.13, k: 0.05 },
    ],
  },
  chef: {
    work: 'hop', face: [0, -0.42, 0.22],
    parts: [
      { t: 'ball', p: P(-0.5, 0.42), r: 0.44 },
      { t: 'ball', p: P(0.5, 0.42), r: 0.44 },
      { t: 'ball', p: P(0, 0.6), r: 0.52 },
      { t: 'ball', p: P(0, 0.34, 0.2), r: 0.46 },
      { t: 'rod', a: P(0, 0.1), b: P(0, -0.62), r: 0.56, r2: 0.5, k: 0.16 },
      { t: 'box', p: P(0, -1.2), s: [1, 0.36, 1], e: 0.02, cut: true, k: 0.12 },
    ],
  },
  scales: {
    work: 'rock', face: [0, 0.6, 0.14],
    parts: [
      { t: 'rod', a: P(0, 0.7), b: P(0, -0.82), r: 0.13 },
      { t: 'ball', p: P(0, 0.62), r: 0.34, k: 0.08 },
      { t: 'rod', a: P(-0.82, 0.56), b: P(0.82, 0.56), r: 0.1, k: 0.06 },
      { t: 'rod', a: P(-0.82, 0.5), b: P(-0.82, -0.06), r: 0.055, k: 0.03 },
      { t: 'rod', a: P(0.82, 0.5), b: P(0.82, -0.06), r: 0.055, k: 0.03 },
      { t: 'egg', p: P(-0.82, -0.2), s: [0.42, 0.2, 0.38], k: 0.04 },
      { t: 'egg', p: P(0.82, -0.2), s: [0.42, 0.2, 0.38], k: 0.04 },
      { t: 'box', p: P(0, -0.9), s: [0.52, 0.12, 0.36], e: 0.1, k: 0.08 },
    ],
  },
  megaphone: {
    work: 'pump', face: [0.4, 0.2, 0.18],
    parts: [
      { t: 'rod', a: P(-0.72, 0.02), b: P(0.46, 0.22), r: 0.22, r2: 0.66 },
      { t: 'egg', p: P(1.06, 0.32), s: [0.4, 0.62, 0.62], rot: [0, 0, 9.6], cut: true, k: 0.08 },
      { t: 'rod', a: P(-0.36, -0.1), b: P(-0.22, -0.82), r: 0.16, k: 0.06 },
      { t: 'ball', p: P(-0.84, 0), r: 0.26, k: 0.06 },
    ],
  },
  cup: {
    work: 'rock', face: [-0.12, 0, 0.25],
    parts: [
      { t: 'rod', a: P(-0.12, 0.3), b: P(-0.12, -0.3), r: 0.68, r2: 0.56 },
      { t: 'box', p: P(-0.12, 1.1), s: [1, 0.5, 1], e: 0.02, cut: true, k: 0.06 },
      { t: 'egg', p: P(-0.12, 0.62), s: [0.5, 0.26, 0.5], cut: true, k: 0.08 },
      { t: 'ring', p: P(0.66, 0), r: 0.32, w: 0.12, k: 0.05 },
      { t: 'box', p: P(-0.12, -1.16), s: [1, 0.4, 1], e: 0.02, cut: true, k: 0.1 },
    ],
  },
  house: {
    work: 'hop', face: [0, -0.12, 0.24],
    parts: [
      { t: 'box', p: P(0, -0.38), s: [0.7, 0.56, 0.42], e: 0.1 },
      { t: 'poly', pts: [[0, 1.02], [1.04, 0.14], [0.92, 0.02], [-0.92, 0.02], [-1.04, 0.14]], h: 0.5, e: 0.1, k: 0.06 },
      { t: 'box', p: P(0.56, 0.7), s: [0.13, 0.28, 0.14], e: 0.05, k: 0.05 },
    ],
  },
  plane: {
    work: 'rock', face: [0, 0.12, 0.17],
    parts: [
      { t: 'egg', p: P(0, 0.08), s: [0.4, 0.44, 0.96] },
      { t: 'box', p: P(0, -0.02, -0.05), s: [1.16, 0.08, 0.3], e: 0.07, k: 0.12 },
      { t: 'box', p: P(0, 0.56, -0.74), s: [0.08, 0.36, 0.18], e: 0.07, k: 0.1 },
      { t: 'box', p: P(0, 0.2, -0.82), s: [0.5, 0.07, 0.16], e: 0.06, k: 0.1 },
      { t: 'ball', p: P(-0.56, -0.2, 0.06), r: 0.18, k: 0.05 },
      { t: 'ball', p: P(0.56, -0.2, 0.06), r: 0.18, k: 0.05 },
    ],
  },
  trophy: {
    work: 'hop', face: [0, 0.42, 0.2],
    parts: [
      { t: 'rod', a: P(0, 0.62), b: P(0, 0.2), r: 0.58, r2: 0.4 },
      { t: 'box', p: P(0, 1.36), s: [1, 0.5, 1], e: 0.02, cut: true, k: 0.08 },
      { t: 'ring', p: P(-0.62, 0.46), r: 0.26, w: 0.09, k: 0.04 },
      { t: 'ring', p: P(0.62, 0.46), r: 0.26, w: 0.09, k: 0.04 },
      { t: 'rod', a: P(0, -0.1), b: P(0, -0.66), r: 0.15, k: 0.12 },
      { t: 'box', p: P(0, -0.82), s: [0.5, 0.16, 0.36], e: 0.1, k: 0.08 },
    ],
  },
  mail: {
    work: 'hop', face: [0, -0.4, 0.26],
    parts: [
      { t: 'box', p: P(0, 0), s: [1.08, 0.74, 0.25], e: 0.14 },
      { t: 'poly', pts: [[-0.98, 0.7], [0, -0.02], [0.98, 0.7]], h: 0.06, e: 0.04, z: 0.27, k: 0.03 },
      { t: 'rod', a: P(-1.02, 0.6, 0.27), b: P(0, -0.14, 0.27), r: 0.07, cut: true, k: 0.04 },
      { t: 'rod', a: P(1.02, 0.6, 0.27), b: P(0, -0.14, 0.27), r: 0.07, cut: true, k: 0.04 },
    ],
  },
  flask: {
    work: 'rock', face: [0, -0.36, 0.26],
    parts: [
      { t: 'rod', a: P(0, 0.3), b: P(0, -0.4), r: 0.22, r2: 0.66 },
      { t: 'rod', a: P(0, 0.2), b: P(0, 0.84), r: 0.23, k: 0.1 },
      { t: 'ring', p: P(0, 0.92), r: 0.24, w: 0.1, rot: [90, 0, 0], k: 0.05 },
      { t: 'box', p: P(0, -1.26), s: [1, 0.36, 1], e: 0.02, cut: true, k: 0.12 },
    ],
  },
  key: {
    work: 'scan', face: [0, 0.56, 0.18],
    parts: [
      { t: 'ball', p: P(0, 0.54), r: 0.52 },
      { t: 'rod', a: P(0, 0.2), b: P(0, -0.98), r: 0.15, k: 0.1 },
      { t: 'rod', a: P(0, -0.54), b: P(0.36, -0.54), r: 0.12, k: 0.04 },
      { t: 'rod', a: P(0, -0.9), b: P(0.42, -0.9), r: 0.12, k: 0.04 },
    ],
  },
  tick: {
    work: 'hop', face: [-0.2, -0.5, 0.17],
    parts: [
      { t: 'rod', a: P(-0.82, 0.06), b: P(-0.22, -0.52), r: 0.31 },
      { t: 'rod', a: P(-0.22, -0.52), b: P(0.86, 0.66), r: 0.31, k: 0.05 },
    ],
  },
  star: { work: 'spin', face: [0, 0.06, 0.2], parts: [{ t: 'poly', pts: star, h: 0.3, e: 0.2 }] },
  dumbbell: {
    work: 'pump', face: [0, 0, 0.17],
    parts: [
      { t: 'rod', a: P(-0.8, 0), b: P(0.8, 0), r: 0.24 },
      { t: 'disc', p: P(-0.72, 0), r: 0.6, h: 0.17, e: 0.12, rot: [0, 90, 0], k: 0.05 },
      { t: 'disc', p: P(0.72, 0), r: 0.6, h: 0.17, e: 0.12, rot: [0, 90, 0], k: 0.05 },
      { t: 'disc', p: P(-1.04, 0), r: 0.42, h: 0.13, e: 0.1, rot: [0, 90, 0], k: 0.05 },
      { t: 'disc', p: P(1.04, 0), r: 0.42, h: 0.13, e: 0.1, rot: [0, 90, 0], k: 0.05 },
    ],
  },
  cloud: {
    work: 'rock', face: [0, 0.06, 0.25],
    parts: [
      { t: 'ball', p: P(-0.64, -0.16), r: 0.42 },
      { t: 'ball', p: P(0.66, -0.12), r: 0.46 },
      { t: 'ball', p: P(-0.14, 0.2), r: 0.58 },
      { t: 'ball', p: P(0.34, 0.1), r: 0.48 },
      { t: 'rod', a: P(-0.6, -0.3), b: P(0.6, -0.3), r: 0.3, k: 0.12 },
    ],
  },
  headset: {
    work: 'pump', face: [0, 0.06, 0.24],
    parts: [
      { t: 'ring', p: P(0, 0.06), r: 0.86, w: 0.11 },
      { t: 'box', p: P(0, -0.9), s: [1.3, 0.86, 0.6], e: 0.02, cut: true, k: 0.04 },
      { t: 'egg', p: P(0, -0.04), s: [0.68, 0.7, 0.46], k: 0.03 },
      { t: 'disc', p: P(-0.86, -0.04), r: 0.34, h: 0.17, e: 0.11, rot: [0, 90, 0], k: 0.05 },
      { t: 'disc', p: P(0.86, -0.04), r: 0.34, h: 0.17, e: 0.11, rot: [0, 90, 0], k: 0.05 },
      { t: 'rod', a: P(-0.9, -0.26, 0.06), b: P(-0.7, -0.62, 0.34), r: 0.07, k: 0.04 },
      { t: 'rod', a: P(-0.7, -0.62, 0.34), b: P(-0.26, -0.6, 0.6), r: 0.07, k: 0.03 },
      { t: 'egg', p: P(-0.18, -0.57, 0.62), s: [0.17, 0.12, 0.12], k: 0.03 },
    ],
  },
  people: {
    work: 'hop', face: [0, 0.4, 0.15],
    parts: [
      { t: 'egg', p: P(0, -0.62), s: [0.68, 0.62, 0.44] },
      { t: 'egg', p: P(-0.8, -0.6, -0.16), s: [0.46, 0.48, 0.34], k: 0.02 },
      { t: 'egg', p: P(0.8, -0.6, -0.16), s: [0.46, 0.48, 0.34], k: 0.02 },
      { t: 'box', p: P(0, -1.2), s: [1.5, 0.42, 1], e: 0.02, cut: true, k: 0.1 },
      { t: 'ball', p: P(0, 0.4), r: 0.46, k: 0.02 },
      { t: 'ball', p: P(-0.8, 0.14, -0.16), r: 0.31, k: 0.02 },
      { t: 'ball', p: P(0.8, 0.14, -0.16), r: 0.31, k: 0.02 },
    ],
  },
  calculator: {
    work: 'pump', face: [0, 0.54, 0.22],
    parts: [
      { t: 'box', p: P(0, 0), s: [0.74, 1, 0.22], e: 0.14 },
      { t: 'box', p: P(0, 0.54, 0.3), s: [0.54, 0.27, 0.13], e: 0.08, cut: true, k: 0.05 },
      ...[-0.4, 0, 0.4].flatMap((x) => [0.04, -0.3, -0.64].map((y): Part => ({ t: 'egg', p: P(x, y, 0.2), s: [0.145, 0.125, 0.12], k: 0.02 }))),
    ],
  },
  cap: {
    work: 'rock', face: [0, -0.2, 0.2],
    parts: [
      { t: 'rod', a: P(0, 0.14), b: P(0, -0.36), r: 0.56, r2: 0.64 },
      { t: 'box', p: P(0, -0.98), s: [1, 0.42, 1], e: 0.02, cut: true, k: 0.12 },
      { t: 'poly', p: P(0, 0.48, 0), pts: [[0, 1.1], [1.1, 0], [0, -1.1], [-1.1, 0]], h: 0.1, e: 0.08, rot: [-74, 0, 0], k: 0.05 },
      { t: 'egg', p: P(0, 0.6, 0.03), s: [0.13, 0.08, 0.13], k: 0.03 },
      { t: 'rod', a: P(0, 0.62, 0.04), b: P(0.84, 0.5, 0.2), r: 0.055, k: 0.03 },
      { t: 'rod', a: P(0.84, 0.5, 0.22), b: P(0.88, -0.12, 0.26), r: 0.06, k: 0.02 },
      { t: 'rod', a: P(0.88, -0.1, 0.26), b: P(0.89, -0.4, 0.26), r: 0.09, r2: 0.15, k: 0.03 },
    ],
  },
  nib: {
    work: 'scribble', face: [0.2, 0.3, 0.16],
    parts: tilt(-32, [
      { t: 'poly', h: 0.23, e: 0.15, pts: [[0, -1.2], [0.15, -0.8], [0.36, -0.4], [0.57, -0.04], [0.6, 0.2], [0.44, 0.62], [-0.44, 0.62], [-0.6, 0.2], [-0.57, -0.04], [-0.36, -0.4], [-0.15, -0.8]] },
      { t: 'box', p: P(0, 0.82), s: [0.52, 0.2, 0.28], e: 0.11, k: 0.03 },
      { t: 'rod', a: P(0, -0.2, -0.5), b: P(0, -0.2, 0.5), r: 0.15, cut: true, k: 0.05 },
      { t: 'box', p: P(0, -0.74, 0.16), s: [0.04, 0.5, 0.16], e: 0.02, cut: true, k: 0.03 },
    ]),
  },
  phone: {
    work: 'rock', face: [-0.24, -0.24, 0.14],
    parts: [
      { t: 'rod', a: P(-0.66, 0.62), b: P(-0.56, 0.16), r: 0.25 },
      { t: 'rod', a: P(-0.56, 0.16), b: P(-0.25, -0.25), r: 0.25, r2: 0.28, k: 0.05 },
      { t: 'rod', a: P(-0.25, -0.25), b: P(0.16, -0.56), r: 0.28, r2: 0.25, k: 0.05 },
      { t: 'rod', a: P(0.16, -0.56), b: P(0.62, -0.66), r: 0.25, k: 0.05 },
      { t: 'box', p: P(-0.42, 0.78), s: [0.4, 0.27, 0.33], e: 0.16, rot: [0, 0, -14], k: 0.07 },
      { t: 'box', p: P(0.78, -0.42), s: [0.27, 0.4, 0.33], e: 0.16, rot: [0, 0, 14], k: 0.07 },
    ],
  },
  calendar: {
    work: 'hop', face: [0, 0.04, 0.24],
    parts: [
      { t: 'box', p: P(0, -0.12), s: [0.92, 0.82, 0.2], e: 0.14 },
      { t: 'rod', a: P(-1, 0.4, 0.22), b: P(1, 0.4, 0.22), r: 0.07, cut: true, k: 0.05 },
      { t: 'rod', a: P(-0.44, 0.58), b: P(-0.44, 0.94), r: 0.12, k: 0.04 },
      { t: 'rod', a: P(0.44, 0.58), b: P(0.44, 0.94), r: 0.12, k: 0.04 },
      ...[-0.54, -0.18, 0.18, 0.54].flatMap((x) => [-0.36, -0.66].map((y): Part => ({ t: 'box', p: P(x, y, 0.2), s: [0.12, 0.095, 0.1], e: 0.06, k: 0.02 }))),
    ],
  },
  clipboard: {
    work: 'scan', face: [0, 0.28, 0.22],
    parts: [
      { t: 'box', p: P(0, -0.1), s: [0.78, 0.92, 0.17], e: 0.13 },
      { t: 'box', p: P(0, 0.84), s: [0.36, 0.14, 0.26], e: 0.1, k: 0.03 },
      { t: 'ball', p: P(0, 1), r: 0.16, k: 0.05 },
      { t: 'rod', a: P(-0.32, -0.4, 0.2), b: P(-0.08, -0.64, 0.2), r: 0.1, k: 0.02 },
      { t: 'rod', a: P(-0.08, -0.64, 0.2), b: P(0.38, -0.14, 0.2), r: 0.1, k: 0.02 },
    ],
  },
  whistle: {
    work: 'pump', face: [-0.26, -0.16, 0.2],
    parts: [
      { t: 'disc', p: P(-0.26, -0.18), r: 0.64, h: 0.32, e: 0.16 },
      { t: 'box', p: P(0.44, 0.26), s: [0.72, 0.2, 0.3], e: 0.1, k: 0.04 },
      { t: 'box', p: P(0.3, 0.5), s: [0.13, 0.2, 0.5], e: 0.03, rot: [0, 0, -24], cut: true, k: 0.03 },
      { t: 'ring', p: P(-0.98, 0.12), r: 0.16, w: 0.07, k: 0.03 },
    ],
  },
  bell: {
    work: 'pump', face: [0, 0.06, 0.25],
    parts: [
      { t: 'ball', p: P(0, -0.3), r: 0.88 },
      { t: 'box', p: P(0, -1.4), s: [1.2, 0.9, 1.2], e: 0.02, cut: true, k: 0.06 },
      { t: 'disc', p: P(0, -0.6), r: 0.98, h: 0.12, e: 0.1, rot: [90, 0, 0], k: 0.02 },
      { t: 'rod', a: P(0, 0.5), b: P(0, 0.7), r: 0.1, k: 0.04 },
      { t: 'egg', p: P(0, 0.76), s: [0.24, 0.13, 0.24], k: 0.02 },
    ],
  },
  briefcase: {
    work: 'hop', face: [0, 0.16, 0.26],
    parts: [
      { t: 'box', p: P(0, -0.14), s: [1.04, 0.68, 0.28], e: 0.15 },
      { t: 'ring', p: P(0, 0.54), r: 0.3, w: 0.1, k: 0.03 },
      { t: 'rod', a: P(-1.1, -0.22, 0.3), b: P(1.1, -0.22, 0.3), r: 0.055, cut: true, k: 0.04 },
      { t: 'box', p: P(0, -0.22, 0.28), s: [0.15, 0.13, 0.08], e: 0.06, k: 0.02 },
    ],
  },
  question: {
    work: 'hop', face: [0.02, 0.8, 0.2],
    parts: [
      ...line(0.27, [-0.52, 0.34], [-0.42, 0.62], [-0.16, 0.79], [0.16, 0.79], [0.42, 0.62], [0.47, 0.32], [0.3, 0.08], [0.08, -0.08], [0.02, -0.28]),
      { t: 'ball', p: P(0.02, -0.92), r: 0.31, k: 0.02 },
    ],
  },
  football: { work: 'spin', face: [0, 0.12, 0.26], parts: [{ t: 'ball', p: P(0, 0), r: 1, seams: true }] },
  bed: {
    work: 'rock', face: [0.16, 0.02, 0.2],
    parts: [
      { t: 'box', p: P(0, -0.34), s: [1.1, 0.24, 0.5], e: 0.14 },
      { t: 'box', p: P(-1, 0.06), s: [0.13, 0.66, 0.52], e: 0.1, k: 0.05 },
      { t: 'egg', p: P(-0.6, 0.06), s: [0.32, 0.22, 0.4], k: 0.05 },
      { t: 'egg', p: P(0.3, 0), s: [0.78, 0.3, 0.5], k: 0.08 },
    ],
  },
};

/** A library name, or any symbol or emoji to cast. */
export function moldFor(name: string | undefined): Mold {
  const key = (name ?? '').trim();
  if (Object.hasOwn(MOLDS, key.toLowerCase())) return MOLDS[key.toLowerCase()];
  return key && [...key].length <= 4 ? { glyph: key, work: 'hop' } : MOLDS.ball;
}
