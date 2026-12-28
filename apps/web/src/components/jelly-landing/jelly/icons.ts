// The shapes as icons for the particle landing (/landing-new-4): no faces, more detail, and a second colour.
// What is not listed here keeps its shape from molds.ts, in one colour.
import { MOLDS, type Mold, type Part, type V2, type V3 } from './molds';

export interface Icon { mold: Mold; /** Skin inside these is painted in the light colour. */ light?: Part[]; /** Painted red, over everything else. */ red?: Part[] }

const parts = (name: string) => MOLDS[name].parts!;
const rod = (a: V3, b: V3, r: number, more: Partial<Part> = {}) => ({ t: 'rod', a, b, r, k: 0.03, ...more }) as Part;
const cut = { cut: true, k: 0.03 };

/** A page of the open book, and the lines of text pressed into it. Turned about its middle like the cover under it. */
const PAGE = 20;
const page = (side: 1 | -1) => {
  const a = (-side * PAGE * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), x0 = side * 0.53;
  const on = (u: number, y: number, w: number): V3 => [x0 + u * c + w * s, y, 0.1 - u * s + w * c];
  const lines = [0.36, 0.1, -0.16, -0.42].map((y, i) => [on(-0.34, y, 0.15), on(i === 3 ? 0.04 : 0.34, y, 0.15)] as const);
  return {
    cover: { t: 'box', p: [side * 0.57, 0, -0.07], s: [0.59, 0.8, 0.075], e: 0.06, rot: [0, -side * PAGE, 0], k: 0.06 } as Part,
    paper: { t: 'box', p: [x0, 0.02, 0.1], s: [0.48, 0.65, 0.13], e: 0.09, rot: [0, -side * PAGE, 0], k: 0.05 } as Part,
    lines: (r: number) => lines.map(([p, q]) => rod(p, q, r, cut)),
  };
};
const L = page(-1), R = page(1);
const star: V2[] = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * Math.PI, r = i % 2 ? 0.12 : 0.25; return [Math.sin(a) * r, Math.cos(a) * r]; });
const hands = (r: number, more = {}) => [rod([0, 0, 0.27], [0, 0.4, 0.27], r, more), rod([0, 0, 0.27], [0.27, -0.14, 0.27], r, more)];
const slash = rod([-0.19, -0.68, 0], [0.19, 0.7, 0], 0.15), dots = [-0.42, 0, 0.42].map((x): Part => ({ t: 'ball', p: [x, 0.18, 0.29], r: 0.135, k: 0.02 }));
const keys = [-0.42, 0, 0.42].flatMap((x) => [0.04, -0.32, -0.68].map((y): Part => ({ t: 'box', p: [x, y, 0.22], s: [0.15, 0.125, 0.1], e: 0.07, k: 0.02 })));
const crest: Part = { t: 'poly', p: [0, 0.36, 0.44], pts: star, h: 0.13, e: 0.05, k: 0.02 };
const hub: Part = { t: 'ring', p: [0, 0, 0.21], r: 0.44, w: 0.085, k: 0.03 };

const ICONS: Record<string, Icon> = {
  code: { mold: { parts: [...parts('code').slice(0, 4), slash] }, light: [slash] },
  book: {
    mold: { parts: [L.cover, R.cover, L.paper, R.paper, ...L.lines(0.05), ...R.lines(0.05)] },
    light: [L.paper, R.paper, ...L.lines(0.1), ...R.lines(0.1)], // wide enough that the paint ends outside the groove
  },
  calculator: { mold: { parts: [...parts('calculator').slice(0, 2), ...keys] }, light: keys },
  gear: { mold: { parts: [...parts('gear'), hub, { t: 'disc', p: [0, 0, 0], r: 0.29, h: 1, cut: true, k: 0.08 }] }, light: [hub] },
  chat: { mold: { parts: [...parts('chat'), ...dots] }, light: dots },
  pencil: { mold: MOLDS.pencil, light: [parts('pencil')[1]] },
  people: { mold: MOLDS.people, light: parts('people').slice(4) },
  cap: { mold: MOLDS.cap, light: parts('cap').slice(3) },
  bulb: { mold: MOLDS.bulb, light: parts('bulb').slice(2) },
  clipboard: { mold: MOLDS.clipboard, light: parts('clipboard').slice(1) },
  megaphone: { mold: MOLDS.megaphone, light: [{ ...parts('megaphone')[1], cut: false } as Part] },
  clock: {
    mold: { parts: [...parts('clock'), ...hands(0.06)] },
    light: [{ t: 'disc', p: [0, 0, 0.32], r: 0.56, h: 0.12, e: 0.02 }, ...hands(0.115, cut)],
  },
  trophy: { mold: { parts: [...parts('trophy'), crest] }, light: [crest, parts('trophy')[5]] },
  chart: { mold: MOLDS.chart, light: [parts('chart')[2]] },
  calendar: { mold: MOLDS.calendar, light: parts('calendar').slice(4) },
  briefcase: { mold: MOLDS.briefcase, light: [parts('briefcase')[1], parts('briefcase')[3]] },
  question: { mold: MOLDS.question, light: parts('question').slice(-1) },
};

/** Himself, when he is nobody else: a head on its shoulders, without a face. */
export const FIGURE: Icon = {
  mold: {
    parts: [
      { t: 'rod', a: [0, 0.78, 0], b: [0, 0.46, 0.03], r: 0.45, r2: 0.35 },
      { t: 'rod', a: [0, 0.35, -0.03], b: [0, -0.3, -0.03], r: 0.24, k: 0.08 },
      { t: 'rod', a: [0, -0.36, 0], b: [-0.74, -0.72, 0], r: 0.27, r2: 0.36, k: 0.16 },
      { t: 'rod', a: [0, -0.36, 0], b: [0.74, -0.72, 0], r: 0.27, r2: 0.36, k: 0.16 },
      { t: 'box', p: [0, -1.1, 0], s: [1.06, 0.42, 0.36], e: 0.3, k: 0.14 },
    ],
  },
};

const known = new Map(Object.entries(ICONS).map(([name, icon]) => [MOLDS[name], icon]));
export const iconFor = (mold: Mold): Icon => known.get(mold) ?? (mold.parts || mold.glyph ? { mold } : FIGURE);
/** This one keeps turning, like a wheel. */
export const turns = (mold: Mold) => mold === ICONS.gear.mold;
