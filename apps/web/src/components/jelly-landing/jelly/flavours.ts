// Flavours. Each has the jelly itself, the milk of the same fruit that fills the air around it, cream for the big word
// on the wall, and an ink for everything there is to read.
import type { V3 } from './molds';

export interface Flavour { jelly: string; milk: string; ink: string; /** The big word on the wall. */ word: string; /** What is left of white light after one unit of jelly. */ clear: V3; /** What it glows with. */ lit: V3 }

export const FLAVOURS = {
  strawberry: { jelly: '#ef1f52', milk: '#ff9fb2', ink: '#57061f', word: '#fff1f3', clear: [0.82, 0.075, 0.16], lit: [1, 0.1, 0.2] },
  orange: { jelly: '#f76a00', milk: '#ffb066', ink: '#571d00', word: '#fff5ea', clear: [0.86, 0.33, 0.03], lit: [1, 0.36, 0.03] },
  lemon: { jelly: '#eaa800', milk: '#ffd14a', ink: '#4a3300', word: '#fffbe8', clear: [0.9, 0.6, 0.03], lit: [1, 0.62, 0.03] },
  lime: { jelly: '#4fa800', milk: '#b4e356', ink: '#1d3d00', word: '#f8ffe6', clear: [0.36, 0.8, 0.05], lit: [0.42, 0.9, 0.06] },
  blueberry: { jelly: '#0b7df0', milk: '#8ec5ff', ink: '#052a55', word: '#f1f8ff', clear: [0.05, 0.38, 0.86], lit: [0.07, 0.42, 1] },
  grape: { jelly: '#8f35e6', milk: '#c9a2ff', ink: '#2f0c5e', word: '#f8f2ff', clear: [0.42, 0.1, 0.8], lit: [0.55, 0.15, 1] },
  cola: { jelly: '#8b3a12', milk: '#dfa27c', ink: '#3d1508', word: '#fff3ea', clear: [0.6, 0.2, 0.06], lit: [0.8, 0.3, 0.08] },
  mint: { jelly: '#00b096', milk: '#7adfc8', ink: '#00382f', word: '#effffb', clear: [0.03, 0.6, 0.47], lit: [0.02, 0.52, 0.4] },
  /** Blueberry jelly on hardly any milk at all: a page where every other colour stays true. */
  ice: { jelly: '#0b7df0', milk: '#dcecff', ink: '#052a55', word: '#ffffff', clear: [0.05, 0.38, 0.86], lit: [0.07, 0.42, 1] },
} satisfies Record<string, Flavour>;

/** The page before he arrives. */
export const BLANK = '#fff4f5';

export type FlavourName = keyof typeof FLAVOURS;
/** The ones a role can come in. */
export const FLAVOUR_NAMES = (Object.keys(FLAVOURS) as FlavourName[]).filter((f) => f !== 'ice');

export const linear = (hex: string): V3 => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2)) as V3;
/** How strongly jelly that lets this much through soaks up each colour, per unit of it. */
export const soak = (clear: number) => -Math.log(Math.max(clear, 0.01)) / 1.25;
