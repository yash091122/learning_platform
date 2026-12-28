// What he turns into on /landing-new-5: things from working life, in black with white inlays. Each takes the place of the
// shape of the same name in molds.ts; whatever is not listed here keeps its own.
import type { Icon } from './icons';
import { MOLDS, type Mold, type Part, type V2, type V3, type Work } from './molds';

const box = (x: number, y: number, z: number, w: number, h: number, d: number, e = 0.05, more: Partial<Part> = {}) => ({ t: 'box', p: [x, y, z], s: [w, h, d], e, k: 0.015, ...more }) as Part;
const rod = (a: V3, b: V3, r: number, more: Partial<Part> = {}) => ({ t: 'rod', a, b, r, k: 0.015, ...more }) as Part;
const poly = (pts: V2[], z: number, h: number, e = 0.03) => ({ t: 'poly', pts, z, h, e, k: 0.015 }) as Part;
/** White, laid into a face at depth `z`: a panel, or a line through some points. */
const panel = (x: number, y: number, z: number, w: number, h: number) => box(x, y, z, w, h, 0.09, 0.02);
const stroke = (z: number, r: number, ...pts: V2[]) => pts.slice(1).map((b, i) => rod([...pts[i], z], [...b, z], r));
const cut = { cut: true, k: 0.02 };

/** DSA: a tree, with the way down to one leaf lit up. */
const node = ([x, y]: V2, s = 0.2, d = 0.15) => box(x, y, 0, s, s, d, 0.05);
const ROOT: V2 = [0, 0.8], LEFT: V2 = [-0.56, 0.02], RIGHT: V2 = [0.56, 0.02], LEAVES: V2[] = [[-0.9, -0.78], [-0.28, -0.78], [0.28, -0.78], [0.9, -0.78]];
const path = [ROOT, LEFT, LEAVES[1]];

/** System design: three servers in a rack. */
const UNITS = [0.66, 0, -0.66];

const keys = [-0.42, 0, 0.42].flatMap((x) => [0.1, -0.29, -0.68].map((y) => box(x, y, 0.15, 0.14, 0.13, 0.07, 0.03)));
const letter = box(0, 0.36, -0.12, 0.76, 0.66, 0.05, 0.03);
const bar = (x: number, top: number) => box(x, (top - 0.86) / 2, 0, 0.17, (top + 0.86) / 2, 0.17, 0.04);
const person = (x: number, z: number, big = 1, more = 0): Part[] => [{ t: 'ball', p: [x, 0.5 * big, z], r: 0.33 * big + more, k: 0.01 }, { t: 'egg', p: [x, -0.62, z], s: [0.62 * big + more, 0.62 * big + more, 0.3 * big + more], k: 0.01 }];
const YOU: Part[] = [{ t: 'ball', p: [-0.36, 0.06, 0], r: 0.32, k: 0.01 }, { t: 'egg', p: [-0.36, -0.86, 0], s: [0.62, 0.52, 0.32], k: 0.01 }];
const SAID = [box(0.42, 0.7, 0, 0.56, 0.38, 0.12, 0.12), poly([[0.06, 0.44], [0.42, 0.38], [0.06, 0.08]], 0, 0.12, 0.03)], LINES = [0.8, 0.6].map((y, i) => box(i ? 0.34 : 0.42, y, 0.14, i ? 0.24 : 0.32, 0.045, 0.06, 0.02, cut));

/** Nearly all the way round, for an arrow that comes back to where it began. */
const AGAIN = Array.from({ length: 15 }, (_, i): V2 => { const a = ((50 + i * 20) * Math.PI) / 180; return [-0.14 + Math.cos(a) * 0.33, -0.08 + Math.sin(a) * 0.33]; });
/** The bow of a question mark, and the stem under it. */
const HOOK: V2[] = [...Array.from({ length: 13 }, (_, i): V2 => { const a = ((172 - i * 18.5) * Math.PI) / 180; return [Math.cos(a) * 0.46, 0.5 + Math.sin(a) * 0.46]; }), [0, -0.12], [0, -0.4]];
/** Himself, when he is nobody else: whoever is on the other end of the call. */
const HEAD: Part = { t: 'egg', p: [0, 0.58, 0], s: [0.4, 0.43, 0.38], k: 0.01 };
const FIGURE: Icon = {
  mold: { parts: [HEAD, { t: 'egg', p: [0, -0.92, 0], s: [0.86, 0.98, 0.42], k: 0.01 }, box(0, -1.4, 0, 2, 0.5, 1, 0.02, cut)] },
};

const make = (work: Work, parts: Part[], light: Part[]): Icon => ({ mold: { work, parts }, light });
const OBJECTS: Record<string, Icon> = {
  code: make('pump',
    [...[ROOT, LEFT, RIGHT, ...LEAVES].map((p) => node(p)), ...([[ROOT, LEFT], [ROOT, RIGHT], [LEFT, LEAVES[0]], [LEFT, LEAVES[1]], [RIGHT, LEAVES[2]], [RIGHT, LEAVES[3]]] as const).flatMap(([a, b]) => stroke(0, 0.06, a, b))],
    [...path.map((p) => node(p, 0.23, 0.2)), ...stroke(0, 0.085, ...path)]),
  calculator: make('pump', [box(0, 0, 0, 0.72, 1, 0.13, 0.07), ...keys], [panel(0, 0.62, 0.14, 0.55, 0.2), box(0.42, -0.68, 0.2, 0.17, 0.16, 0.12, 0.03)]),
  // core CS: a terminal
  book: make('pump', [box(0, 0, 0, 1.04, 0.8, 0.13, 0.08)],
    [...[-0.8, -0.6, -0.4].map((x) => panel(x, 0.57, 0.13, 0.055, 0.055)), panel(0, 0.36, 0.13, 0.9, 0.022), ...stroke(0.13, 0.07, [-0.66, 0.1], [-0.34, -0.16], [-0.66, -0.42]), panel(0.1, -0.42, 0.13, 0.28, 0.06)]),
  gear: make('pump',
    [...UNITS.map((y) => box(0, y, 0, 0.98, 0.27, 0.42, 0.06)), box(0, 0, -0.04, 0.84, 0.8, 0.32, 0.03)],
    UNITS.flatMap((y, i) => [panel(-0.7, y, 0.42, 0.07, 0.07), panel(-0.46, y, 0.42, 0.07, 0.07), panel(0.42, y, 0.42, [0.4, 0.28, 0.4][i], 0.05)])),
  // an interview over video
  chat: make('rock',
    [box(0, 0.28, -0.12, 0.96, 0.66, 0.07, 0.05), box(0, -0.52, 0.24, 1.14, 0.06, 0.44, 0.05, { rot: [16, 0, 0] })],
    [{ t: 'disc', p: [0, 0.48, -0.05], r: 0.2, h: 0.09, e: 0.02 }, { t: 'egg', p: [0, -0.12, -0.05], s: [0.42, 0.34, 0.5], k: 0.01 }, box(0, -0.62, 0, 2, 0.44, 1, 0.01, cut)]),
  // the CV itself
  pencil: make('scan',
    [poly([[-0.74, 1], [0.38, 1], [0.74, 0.64], [0.74, -1], [-0.74, -1]], 0, 0.1)],
    [panel(-0.36, 0.56, 0.1, 0.2, 0.22), panel(0.16, 0.44, 0.1, 0.2, 0.045), panel(0.1, 0.66, 0.1, 0.14, 0.045), ...[0.08, -0.18, -0.44, -0.7].map((y, i) => panel(i === 3 ? -0.2 : 0, y, 0.1, i === 3 ? 0.36 : 0.56, 0.045))]),
  // the HR round: you, telling about yourself
  people: make('hop',
    [...YOU, box(-0.36, -1.18, 0, 2, 0.4, 1, 0.02, cut), ...SAID, ...LINES],
    [...SAID.map((p) => (p.t === 'box' ? { ...p, s: [0.6, 0.42, 0.16] } : p) as Part), ...LINES]),
  // a live class: the tutor on the screen beside the board, and the light that says it is on
  cap: { ...make('rock',
    [box(0, 0.24, 0, 1.08, 0.7, 0.09, 0.06), box(0, -0.62, -0.02, 0.12, 0.24, 0.06, 0.03), box(0, -0.88, 0.04, 0.44, 0.05, 0.24, 0.04)],
    [{ t: 'disc', p: [0.5, 0.4, 0.09], r: 0.2, h: 0.09, e: 0.02 }, { t: 'egg', p: [0.5, -0.24, 0.09], s: [0.38, 0.34, 0.4], k: 0.01 }, box(0, -0.76, 0, 2, 0.4, 1, 0.01, cut), ...[0.28, 0.06, -0.16].map((y, i) => panel(i === 1 ? -0.52 : -0.44, y, 0.09, i === 1 ? 0.26 : 0.34, 0.045))]),
    red: [box(-0.64, 0.66, 0.09, 0.22, 0.1, 0.09, 0.08)] },
  // a question, sent
  bulb: make('pump',
    [box(0, 0.16, 0, 0.98, 0.7, 0.14, 0.12), poly([[-0.62, -0.4], [-0.08, -0.4], [-0.62, -1]], 0, 0.14, 0.04)],
    [...stroke(0.14, 0.07, [-0.22, 0.36], [-0.14, 0.53], [0.02, 0.6], [0.18, 0.53], [0.24, 0.38], [0.18, 0.22], [0.02, 0.1], [0, -0.04]), panel(0, -0.26, 0.14, 0.08, 0.08)]),
  clipboard: make('scan',
    [box(0, -0.06, 0, 0.78, 0.96, 0.1, 0.06), box(0, 0.9, 0.05, 0.3, 0.11, 0.16, 0.04)],
    [0.4, -0.08, -0.56].flatMap((y) => [...stroke(0.1, 0.05, [-0.54, y], [-0.42, y - 0.12], [-0.22, y + 0.14]), panel(0.26, y, 0.1, 0.3, 0.05)])),
  // the group discussion: three of them
  megaphone: make('pump',
    [...person(-0.66, -0.2, 0.8), ...person(0.66, -0.2, 0.8), ...person(0, 0.16), box(0, -1.14, 0, 2, 0.5, 1, 0.02, cut)],
    [...[-0.66, 0.66].flatMap((x) => person(x, -0.2, 0.8, 0.03)), ...person(0, 0.16, 1, 0.02).map((p) => ({ ...p, ...cut }) as Part)]),
  // two office towers
  briefcase: make('hop',
    [box(-0.3, 0, 0, 0.5, 1, 0.3, 0.04), box(0.54, -0.32, 0, 0.36, 0.68, 0.24, 0.04)],
    [...[-0.6, -0.3, 0].flatMap((x) => [0.72, 0.4, 0.08, -0.24, -0.56].map((y) => panel(x, y, 0.3, 0.075, 0.085))), ...[0.4, 0.68].flatMap((x) => [0.08, -0.24, -0.56].map((y) => panel(x, y, 0.24, 0.075, 0.085)))]),
  chart: make('pump', [bar(-0.75, -0.36), bar(-0.25, 0), bar(0.25, 0.4), bar(0.75, 0.94)], [box(0.75, 0.04, 0, 0.2, 1, 0.22, 0.02)]),
  calendar: make('hop',
    [box(0, -0.08, 0, 0.94, 0.84, 0.12, 0.07), ...[-0.44, 0.44].map((x) => box(x, 0.8, 0, 0.07, 0.16, 0.07, 0.04))],
    [panel(0, 0.46, 0.12, 0.76, 0.045), ...[-0.57, -0.19, 0.19, 0.57].flatMap((x, i) => [0.16, -0.18, -0.52].map((y, j) => (i === 2 && j === 1 ? panel(x, y, 0.12, 0.15, 0.14) : panel(x, y, 0.12, 0.06, 0.055))))]),
  // revision: flashcards, to go over once more
  clock: make('rock',
    [box(0.24, 0.12, -0.16, 0.6, 0.8, 0.05, 0.05, { rot: [0, 0, -16] }), box(-0.14, -0.08, 0.06, 0.64, 0.84, 0.08, 0.07, { rot: [0, 0, 5] })],
    [box(0.24, 0.12, -0.16, 0.65, 0.85, 0.08, 0.02, { rot: [0, 0, -16] }), ...stroke(0.14, 0.06, ...AGAIN), poly([[0.27, -0.03], [0.21, 0.35], [-0.06, 0.08]], 0.14, 0.09, 0.02)]),
  // the offer letter, on its way out of the envelope
  trophy: make('hop',
    [letter, box(0, -0.36, 0.06, 1, 0.62, 0.12, 0.05), ...stroke(0.2, 0.045, [-0.98, 0.24], [0, -0.42], [0.98, 0.24]).map((p) => ({ ...p, ...cut }) as Part)],
    [box(0, 0.36, -0.14, 0.8, 0.7, 0.075, 0.02), ...[0.74, 0.5].map((y, i) => box(i ? 0 : -0.2, y, -0.07, i ? 0.52 : 0.32, 0.045, 0.1, 0.01, cut))]),
  question: make('hop', [...stroke(0, 0.17, ...HOOK), box(0, -0.86, 0, 0.19, 0.19, 0.17, 0.05)], [box(0, -0.86, 0, 0.23, 0.23, 0.21, 0.02)]),
};

const known = new Map(Object.entries(OBJECTS).map(([name, icon]) => [MOLDS[name], icon]));
export const objectFor = (mold: Mold): Icon => known.get(mold) ?? (mold.parts || mold.glyph ? { mold } : FIGURE);

const names = new Map(Object.entries(MOLDS).flatMap(([name, mold]) => (mold.parts ? [[mold, name] as const] : [])));
/** What drawings.ts puts in its place where everything is flat: a drawing, or the sign itself. */
export const drawingFor = (mold: Mold) => names.get(mold) ?? mold.glyph ?? 'figure';
