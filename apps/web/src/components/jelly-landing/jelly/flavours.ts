// Flavours. Each has the jelly itself, the milk of the same fruit that fills the air around it, cream for the big word
// on the wall, and an ink for everything there is to read.
import type { V3 } from './molds';

export interface Flavour { jelly: string; milk: string; ink: string; /** The big word on the wall. */ word: string; /** What is left of white light after one unit of jelly. */ clear: V3; /** What it glows with. */ lit: V3 }

const PLAYFUL = {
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

/** The wall on /landing-new-4 while he is himself, at the top and at the very end. */
const RED = '#d9163a';
export const redWall = (): Flavour => ({ ...FLAVOURS.strawberry, milk: RED });

/** The reds of /landing-new-5: pastels of the red of the logo, all of the same hue, so never orange or pink. This one is for what can be pressed. */
export const PASTEL = '#f54b4b';
/** Under small white lettering. */
const PASTEL_DEEP = '#d43a3a';
/** Its wall, from no red to all of it. */
export const TINTS = ['#ffffff', '#fff1f1', '#ffd4d4', '#ffa8a8', '#ff7d7d'];
/** The big word runs from one to the other. */
export const WORD = ['#ff5454', '#ff7f7f'];
/** The waves of /landing-new-6, from the foot to the top. Dark lettering reads on all of them. */
export const TIDE = ['#f75050', '#ff7d7d', '#ffb9b9', '#fff3f3'];
/** The big word where something moves behind it. */
export const DEEP_WORD = ['#c81e1e', '#e23a3a'];
/** The same for the shaders, as they are seen. */
const glsl = (hex: string) => `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)).join(', ')})`;
export const GL_PASTEL = glsl(PASTEL), GL_PASTEL_DEEP = glsl(PASTEL_DEEP), GL_LIGHT = glsl(TINTS[4]), GL_PALE = glsl(TINTS[2]), GL_WORD = glsl(WORD[0]);
export const GL_TIDE = TIDE.map(glsl);

/** /landing-new-5 keeps these colours whoever is in front. Its wall is painted in papers.ts. */
export const faceWall = (): Flavour => ({ ...FLAVOURS.strawberry, jelly: PASTEL, milk: '#ffffff', ink: '#1a0509', word: PASTEL });

/** /landing-new-8: the same reds, as light in the dark. */
const NIGHT = '#0d0809';
export type Grains = 'night' | 'day';
/** `skin` and `dark` are the grains of the icons (by day only the loose ones) and what is under them, `under` hides the photo, as much as `hides`, `word` is the big word. */
export const GRAIN_LOOKS: Record<Grains, { skin: string; dark: string; under: string; hides: number; word: string[] }> = {
  night: { skin: '#ff8f8f', dark: NIGHT, under: NIGHT, hides: 0.93, word: ['#ff5c5c', '#8f1f26'] },
  day: { skin: '#2a0c11', dark: '#2a0c11', under: '#fff6f5', hides: 0.14, word: WORD },
};
export const nightWall = (): Flavour => ({ ...faceWall(), milk: NIGHT, ink: '#fff1ef' });

/** The page before he arrives. */
export const BLANK = '#fff4f5';

export type FlavourName = keyof typeof PLAYFUL;

/** What is in use now. `dress` changes it, before the stage is built. */
export const FLAVOURS = Object.fromEntries(Object.entries(PLAYFUL).map(([name, f]) => [name, { ...f }])) as Record<FlavourName, Flavour>;

const CREAM = '#fff8f2', CHARCOAL = '#2b2d33';
const mix = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * k + parseInt(b.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('')}`;

/** The mascots' own colours: each page is a lighter shade of whoever is on it. */
const FURRY: Record<FlavourName, Pick<Flavour, 'jelly' | 'milk' | 'ink' | 'word'>> = {
  strawberry: { jelly: '#d27f97', milk: '#f7c6d3', ink: '#4d1f2e', word: '#fff6f8' },
  orange: { jelly: '#e57a58', milk: '#ffc7ab', ink: '#56210f', word: '#fff7f2' },
  lemon: { jelly: '#cfa23c', milk: '#f9df9c', ink: '#473405', word: '#fffbee' },
  lime: { jelly: '#55b083', milk: '#b8e8cb', ink: '#123d28', word: '#f5fff9' },
  blueberry: { jelly: '#519fc6', milk: '#b8def2', ink: '#0f3448', word: '#f5fbff' },
  grape: { jelly: '#8783d1', milk: '#d1cff5', ink: '#29265c', word: '#f9f8ff' },
  cola: { jelly: '#c97353', milk: '#f4c9b0', ink: '#4a2012', word: '#fff7f2' },
  mint: { jelly: '#42a698', milk: '#ade3d9', ink: '#0c3b35', word: '#f3fffc' },
  ice: { jelly: '#519fc6', milk: '#e6f3fa', ink: '#0f3448', word: '#ffffff' },
};

/** Calm: he keeps his colours, but the page around him is cream with a hint of them, and all text is charcoal. */
export function dress({ calm, fur }: { calm: boolean; fur: boolean }) {
  for (const name of Object.keys(PLAYFUL) as FlavourName[]) {
    const f: Flavour = PLAYFUL[name];
    Object.assign(FLAVOURS[name], calm
      ? { milk: mix(f.jelly, CREAM, 0.07), ink: CHARCOAL, word: '#ffffff' }
      : fur ? FURRY[name] : f);
  }
}
/** The ones a role can come in. */
export const FLAVOUR_NAMES = (Object.keys(PLAYFUL) as FlavourName[]).filter((f) => f !== 'ice');

export const linear = (hex: string): V3 => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2)) as V3;
/** How strongly jelly that lets this much through soaks up each colour, per unit of it. */
export const soak = (clear: number) => -Math.log(Math.max(clear, 0.01)) / 1.25;
