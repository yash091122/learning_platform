// The skin of a shape: a smooth closed surface laid through its block of distances (surface nets), and dots spread over it.
import { castHere, H, melt, RES, sample, type Cast } from './bake';
import type { Icon } from './icons';

export interface Skin {
  cast: Cast;
  /** For each corner: where it is, which way the skin faces there, and how far it is from the light paint and from the red. */
  corners: Float32Array; faces: Uint32Array;
  /** For each dot: where it is, and which way the skin faces there. */
  dots: Float32Array;
}
export const CORNER = 8, DOT = 6;

const STEP = (2 * H) / (RES - 1), at = (i: number) => -H + i * STEP;
/** Hand the page back every few milliseconds, so nothing stutters while a shape is made. */
function patience() {
  let until = performance.now() + 5;
  return async () => { if (performance.now() < until) return; await new Promise<void>((done) => setTimeout(done)); until = performance.now() + 5; };
}

/** Put a point down on the skin, and tell which way it faces. `e` is how far to feel around: wider is smoother. */
function settle(vol: Float32Array, p: number[], e: number, passes = 2) {
  let g = [0, 0, 1];
  for (let n = 0; n < passes; n++) {
    const [x, y, z] = p, d = sample(vol, x, y, z);
    g = [sample(vol, x + e, y, z) - sample(vol, x - e, y, z), sample(vol, x, y + e, z) - sample(vol, x, y - e, z), sample(vol, x, y, z + e) - sample(vol, x, y, z - e)];
    const l = Math.hypot(...g) || 1; for (let a = 0; a < 3; a++) { g[a] /= l; p[a] -= g[a] * d; }
  }
  return g;
}

export async function skinOf({ mold, light, red }: Icon, most: number): Promise<Skin> {
  const cast = await castHere(mold), vol = cast.vol; if (!vol) throw new Error('This shape has no skin');
  const rest = patience(), X = RES, Y = RES * RES;

  // one corner in every cell the skin passes through
  const corners: number[] = [], faces: number[] = [], cell = new Int32Array(RES ** 3).fill(-1), painted = light && melt(light), reddened = red && melt(red), { c, f } = cast.fit!;
  for (let k = 0; k < RES - 1; k++) {
    for (let j = 0; j < RES - 1; j++) for (let i = 0; i < RES - 1; i++) {
      const n = k * Y + j * X + i; let inside = 0;
      for (let q = 0; q < 8; q++) if (vol[n + (q & 1) + (q & 2 ? X : 0) + (q & 4 ? Y : 0)] < 0) inside++;
      if (!inside || inside === 8) continue;
      const mid = [0, 0, 0]; let cuts = 0;
      for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) {
        if (q & b) continue;
        const v = vol[n + (q & 1) + (q & 2 ? X : 0) + (q & 4 ? Y : 0)], o = q | b, w = vol[n + (o & 1) + (o & 2 ? X : 0) + (o & 4 ? Y : 0)];
        if (v < 0 === w < 0) continue;
        const t = v / (v - w); cuts++; mid[0] += (q & 1) + (b === 1 ? t : 0); mid[1] += ((q >> 1) & 1) + (b === 2 ? t : 0); mid[2] += (q >> 2) + (b === 4 ? t : 0);
      }
      const p = [at(i + mid[0] / cuts), at(j + mid[1] / cuts), at(k + mid[2] / cuts)], g = settle(vol, p, 0.055, 1);
      cell[n] = corners.length / CORNER;
      const from = [p[0] / f + c[0], p[1] / f + c[1], p[2] / f + c[2]] as const; corners.push(...p, ...g, painted ? painted(...from) : 1, reddened ? reddened(...from) : 1);
    }
    await rest();
  }
  // and a face across every edge that goes through it
  for (let n = Y + X + 1; n < vol.length - Y - X - 1; n++) {
    for (const [e, u, v] of [[1, X, Y], [X, 1, Y], [Y, 1, X]]) {
      if (vol[n] < 0 === vol[n + e] < 0) continue;
      const [p, q, r, s] = [cell[n], cell[n - u], cell[n - u - v], cell[n - v]];
      if (p >= 0 && q >= 0 && r >= 0 && s >= 0) faces.push(p, q, r, p, r, s);
    }
  }
  await rest();

  // dots, evenly and in no order: the first few hundred are as even as all of them
  const near: number[] = [], dots = new Float32Array(most * DOT); for (let n = 0; n < vol.length; n++) if (Math.abs(vol[n]) < STEP) near.push(n);
  for (let i = 0; i < most && near.length; i++) {
    const n = near[Math.floor(Math.random() * near.length)], p = [n % RES, Math.floor(n / X) % RES, Math.floor(n / Y)].map((v) => at(v + Math.random() - 0.5)), g = settle(vol, p, 0.02);
    dots.set(p, i * DOT); dots.set(g, i * DOT + 3);
    if (i % 400 === 0) await rest();
  }
  return { cast, corners: new Float32Array(corners), faces: new Uint32Array(faces), dots };
}
