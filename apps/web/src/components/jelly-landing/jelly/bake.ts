// Casting: turns a mold into a block of signed distances the shader can sample,
// fits it to Jellico's size and finds a good place for the eyes.
import { MOLDS, type Mold, type Part, type V2, type V3 } from './molds';
import { font as fonts } from './font';

/** Voxels along each side of a cast. */
export const RES = 64;
/** Half the width of the cast box, in body units (a round Jellico has radius 1). */
export const H = 1.3;

/** Half the thickness of his plain round self, and how square its edge is (2 would be an egg). */
export const DEEP = 0.44, SOFT = 3.2;

export interface Cast {
  /** What it was cast from. */
  mold: Mold;
  /** Signed distance, x fastest, then y, then z. Null for his plain round self, which the shader does exactly. */
  vol: Float32Array | null;
  /** The lowest point. */
  base: number;
  /** How much stronger the colour must be than in the ball, because the shape is thinner. */
  dense: number;
  eyes: [V3, V3];
  eyeR: number;
  /** How the mold was centred (c) and scaled (f) to his size. */
  fit?: { c: number[]; f: number };
}

type Field = (x: number, y: number, z: number) => number;

export const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** His plain round self, at a moment of its slow wave. The same sums as slab() in shader.ts. */
export function slab(x: number, y: number, z: number, wave: number) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x), t = Math.min(1, Math.max(0, (r - 0.1) / 0.7));
  const w = 1 + t * t * (3 - 2 * t) * (0.011 * Math.sin(3 * a + wave) + 0.003 * Math.sin(5 * a - wave * 0.8 + 1.3) + 0.013 * Math.sin(2 * a - wave * 0.5));
  const u = Math.max(r / w, 1e-3), v = Math.max(Math.abs(z) / DEEP, 1e-3), k = (u ** SOFT + v ** SOFT) ** (1 / SOFT);
  return ((k - 1) * 0.95) / (k ** (1 - SOFT) * Math.hypot(u ** (SOFT - 1) / w, v ** (SOFT - 1) / DEEP));
}
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

/** A rod whose ends may differ in thickness. */
function rodDistance(x: number, y: number, z: number, a: V3, b: V3, r1: number, r2: number) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const l2 = Math.max(bx * bx + by * by + bz * bz, 1e-9), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const px = x - a[0], py = y - a[1], pz = z - a[2];
  const yy = px * bx + py * by + pz * bz, zz = yy - l2;
  const qx = px * l2 - bx * yy, qy = py * l2 - by * yy, qz = pz * l2 - bz * yy;
  const x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(Math.max(x2 * a2 * il2, 0)) + yy * rr) * il2 - r1;
}

/** Give a flat outline thickness and rounded edges. */
const extrude = (d2: number, z: number, h: number, e: number) => {
  const u = d2 + e, v = Math.abs(z) - h + e;
  return Math.min(Math.max(u, v), 0) + Math.hypot(Math.max(u, 0), Math.max(v, 0)) - e;
};

function polygon(pts: V2[]) {
  return (x: number, y: number) => {
    let d = Infinity, s = 1;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i++) {
      const ex = pts[j][0] - pts[i][0], ey = pts[j][1] - pts[i][1], wx = x - pts[i][0], wy = y - pts[i][1];
      const t = Math.min(Math.max((wx * ex + wy * ey) / (ex * ex + ey * ey), 0), 1);
      d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
      const c1 = y >= pts[i][1], c2 = y < pts[j][1], c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * Math.sqrt(d);
  };
}

// the panels of a football: twelve pentagons at the corners of an icosahedron, twenty hexagons between them
const PANELS: [number, number, number, number][] = (() => {
  const g = (1 + Math.sqrt(5)) / 2, out: [number, number, number, number][] = [], t = 0.42, c = Math.cos(t), s = Math.sin(t);
  const put = (x: number, y: number, z: number, w: number) => { const l = Math.hypot(x, y, z); out.push([x / l, (y * c - z * s) / l, (y * s + z * c) / l, w]); };
  for (const a of [-1, 1]) for (const b of [-g, g]) { put(0, a, b, 0); put(a, b, 0, 0); put(b, 0, a, 0); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const d of [-1, 1]) put(a, b, d, 0.018); put(0, a / g, b * g, 0.018); put(a / g, b * g, 0, 0.018); put(a * g, 0, b / g, 0.018); }
  return out;
})();
/** 1 on a seam, 0 on a panel, and the pentagons a little lower than the hexagons. */
function seam(x: number, y: number, z: number) {
  let a = -9, b = -9, w = 0;
  for (const p of PANELS) { const d = x * p[0] + y * p[1] + z * p[2] + p[3]; if (d > a) { b = a; a = d; w = p[3]; } else if (d > b) b = d; }
  const t = Math.min(1, (a - b) / 0.05);
  return Math.max(1 - t * t * (3 - 2 * t), w ? 0 : 0.45);
}

function solid(p: Part): Field {
  switch (p.t) {
    case 'ball': return p.seams ? (x, y, z) => { const l = Math.hypot(x, y, z); return l - p.r + 0.05 * seam(x / (l || 1), y / (l || 1), z / (l || 1)); } : (x, y, z) => Math.hypot(x, y, z) - p.r;
    case 'egg': {
      const [a, b, c] = p.s;
      return (x, y, z) => {
        const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c));
        return k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
      };
    }
    case 'box': {
      const e = p.e ?? 0.08, [a, b, c] = p.s;
      return (x, y, z) => {
        const u = Math.abs(x) - a + e, v = Math.abs(y) - b + e, w = Math.abs(z) - c + e;
        return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - e;
      };
    }
    case 'rod': return (x, y, z) => rodDistance(x, y, z, p.a, p.b, p.r, p.r2 ?? p.r);
    case 'ring': return (x, y, z) => Math.hypot(Math.hypot(x, y) - p.r, z) - p.w;
    case 'disc': return (x, y, z) => extrude(Math.hypot(x, y) - p.r, z, p.h, p.e ?? 0.08);
    case 'poly': {
      const outline = polygon(p.pts), z0 = p.z ?? 0;
      return (x, y, z) => extrude(outline(x, y), z - z0, p.h, p.e ?? 0.08);
    }
  }
}

/** Put a solid where it belongs. */
function placed(p: Part): Field {
  const f = solid(p);
  const at: V3 = ('p' in p && p.p) || [0, 0, 0];
  if (!p.rot) return at[0] || at[1] || at[2] ? (x, y, z) => f(x - at[0], y - at[1], z - at[2]) : f;
  const [a, b, c] = p.rot.map((v) => (v * Math.PI) / 180);
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  // rows of Rz Ry Rx; its transpose takes world to solid
  const m = [cc * cb, cc * sb * sa - sc * ca, cc * sb * ca + sc * sa, sc * cb, sc * sb * sa + cc * ca, sc * sb * ca - cc * sa, -sb, cb * sa, cb * ca];
  return (x, y, z) => {
    const u = x - at[0], v = y - at[1], w = z - at[2];
    return f(m[0] * u + m[3] * v + m[6] * w, m[1] * u + m[4] * v + m[7] * w, m[2] * u + m[5] * v + m[8] * w);
  };
}

export function melt(parts: Part[]): Field {
  const fs = parts.map(placed), ks = parts.map((p) => p.k ?? 0.08), cut = parts.map((p) => !!p.cut);
  return (x, y, z) => {
    let d = fs[0](x, y, z);
    for (let i = 1; i < fs.length; i++) d = cut[i] ? smax(d, -fs[i](x, y, z), ks[i]) : smin(d, fs[i](x, y, z), ks[i]);
    return d;
  };
}

// ---------------------------------------------------------------- letters and emoji

const G = 160;

/** Exact distance to the nearest `true` cell, per row then per column. */
function distances(mask: Uint8Array): Float32Array {
  const d = new Float32Array(G * G), f = new Float32Array(G), v = new Int16Array(G), z = new Float32Array(G + 1);
  for (let i = 0; i < d.length; i++) d[i] = mask[i] ? 0 : 1e6;
  const pass = (start: number, step: number) => {
    for (let q = 0; q < G; q++) f[q] = d[start + q * step];
    let k = 0; v[0] = 0; z[0] = -1e9; z[1] = 1e9;
    for (let q = 1; q < G; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      v[++k] = q; z[k] = s; z[k + 1] = 1e9;
    }
    k = 0;
    for (let q = 0; q < G; q++) { while (z[k + 1] < q) k++; d[start + q * step] = (q - v[k]) ** 2 + f[v[k]]; }
  };
  for (let x = 0; x < G; x++) pass(x, G);
  for (let y = 0; y < G; y++) pass(y * G, 1);
  for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i]);
  return d;
}

function blur(a: Float32Array, r: number) {
  const out = new Float32Array(a.length);
  for (const step of [1, G]) {
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
      const at = step === 1 ? i * G + j : j * G + i;
      let s = 0;
      for (let k = -r; k <= r; k++) s += a[at + (Math.min(G - 1, Math.max(0, j + k)) - j) * step];
      out[at] = s / (2 * r + 1);
    }
    a.set(out);
  }
  return a;
}

/** A symbol as puffy candy: its outline, with the drawing inside pressed in as relief. */
function candy(glyph: string): Field | null {
  const c = document.createElement('canvas'); c.width = c.height = G;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  const picture = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(glyph);
  const font = picture ? '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif' : `${fonts.fat},system-ui,sans-serif`;
  g.font = `100px ${font}`;
  const m = g.measureText(glyph);
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  if (!(w > 0 && h > 0)) return null;
  const size = (100 * (G - 28)) / Math.max(w, h);
  g.font = `${size}px ${font}`;
  const n = g.measureText(glyph);
  g.fillStyle = '#888';
  g.fillText(glyph, (G + n.actualBoundingBoxLeft - n.actualBoundingBoxRight) / 2, (G + n.actualBoundingBoxAscent - n.actualBoundingBoxDescent) / 2);
  const px = g.getImageData(0, 0, G, G).data;
  const inside = new Uint8Array(G * G), outside = new Uint8Array(G * G), lum = new Float32Array(G * G);
  let ink = 0;
  for (let i = 0; i < G * G; i++) {
    const on = px[i * 4 + 3] > 110; ink += +on;
    inside[i] = +on; outside[i] = +!on;
    lum[i] = on ? (0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2]) / 255 : 0.5;
  }
  if (ink < 300) return null;
  const toIn = distances(inside), toOut = distances(outside), d2 = new Float32Array(G * G), relief = new Float32Array(G * G);
  for (let i = 0; i < d2.length; i++) d2[i] = ((toIn[i] - toOut[i]) / (G / 2 - 14)) * 1;
  blur(blur(d2, 1), 1);
  if (picture) {
    const wide = blur(blur(lum.slice(), 9), 9), near = blur(blur(lum, 2), 1);
    for (let i = 0; i < relief.length; i++) relief[i] = Math.max(-0.07, Math.min(0.07, (near[i] - wide[i]) * 0.36));
  }
  const at = (a: Float32Array, u: number, v: number) => {
    const x = Math.min(G - 1.001, Math.max(0, u)), y = Math.min(G - 1.001, Math.max(0, v)), i = x | 0, j = y | 0, fx = x - i, fy = y - j, k = j * G + i;
    return (a[k] * (1 - fx) + a[k + 1] * fx) * (1 - fy) + (a[k + G] * (1 - fx) + a[k + G + 1] * fx) * fy;
  };
  const s = G / 2 - 14;
  return (x, y, z) => {
    const u = x * s + G / 2 - 0.5, v = -y * s + G / 2 - 0.5;
    const edge = at(d2, u, v) + 0.6 * Math.max(0, Math.abs(x) - 1.15, Math.abs(y) - 1.15);
    return extrude(edge, z, 0.32 + (z > 0 ? at(relief, u, v) : 0), 0.26);
  };
}

// ---------------------------------------------------------------- casting

export const ROUND: Cast = { mold: MOLDS.ball, vol: null, base: -1, dense: 1.45, eyes: [[-0.25, 0.12, 0.29], [0.25, 0.12, 0.29]], eyeR: 0.125 };
const casts = new Map<string, Promise<Cast>>();
/** One shape at a time, and only a few milliseconds of it before he gets to move again. */
let line: Promise<unknown> = Promise.resolve(), until = 0;
const pause = () => new Promise<void>((done) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); until = performance.now() + 5; done(); }; c.port2.postMessage(0); });

/** Somebody else who can say what a shape is like, without casting it. */
let instead: ((mold: Mold) => Promise<Cast>) | null = null;
export const castWith = (other: typeof instead) => { instead = other; };

export function castMold(mold: Mold): Promise<Cast> {
  return instead ? instead(mold) : castHere(mold);
}

/** Cast it right here, whoever else could say. */
export function castHere(mold: Mold): Promise<Cast> {
  const key = mold.glyph ? `g:${mold.glyph}` : mold.parts ? `p:${JSON.stringify(mold.parts)}` : '';
  if (!key) return Promise.resolve(ROUND);
  let c = casts.get(key);
  if (!c) { c = line.then(() => cast(mold)).catch(() => ROUND); line = c; casts.set(key, c); }
  return c;
}

async function cast(mold: Mold): Promise<Cast> {
  const raw = mold.glyph ? candy(mold.glyph) : melt(mold.parts!);
  if (!raw) return ROUND;
  // a rough look first, to centre the shape and scale it to about the same amount of jelly as the ball
  const N = 46, R = 1.75, st = (2 * R) / N;
  const lo = [9, 9, 9], hi = [-9, -9, -9]; let cells = 0;
  for (let k = 0; k < N; k++) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const p = [-R + (i + 0.5) * st, -R + (j + 0.5) * st, -R + (k + 0.5) * st], d = raw(p[0], p[1], p[2]);
      if (d < 0) cells++;
      if (d < st * 0.5) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a] - Math.max(0, -d)); hi[a] = Math.max(hi[a], p[a] + Math.max(0, -d)); }
      else i += Math.max(0, Math.floor((d * 0.8) / st) - 1); // nothing that close
    }
    if (performance.now() > until) await pause();
  }
  if (!cells) return ROUND;
  const c = lo.map((v, a) => (v + hi[a]) / 2), half = Math.max(...lo.map((v, a) => (hi[a] - v) / 2));
  const f = Math.min(Math.cbrt(3.7 / (cells * st ** 3)), 1.17 / half);

  const vol = new Float32Array(RES ** 3), q = 1 / f, to = (2 * H) / (RES - 1);
  const at = (i: number, j: number, k: number) => raw((-H + i * to) * q + c[0], (-H + j * to) * q + c[1], (-H + k * to) * q + c[2]) * f;
  // Distances have to be exact only near the skin. Elsewhere they just tell the tracer how far it may
  // jump, so blocks of 4 x 4 x 4 that hold no skin are filled in from their corners.
  const S = 4, M = RES / S + 1, far = new Float32Array(M ** 3), band = to * (S * 0.87 + 2);
  for (let k = 0, n = 0; k < M; k++) { for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) far[n++] = at(i * S, j * S, k * S); if (performance.now() > until) await pause(); }
  for (let bk = 0; bk < M - 1; bk++) for (let bj = 0; bj < M - 1; bj++) {
    for (let bi = 0; bi < M - 1; bi++) {
      const o = (bk * M + bj) * M + bi, v = [far[o], far[o + 1], far[o + M], far[o + M + 1], far[o + M * M], far[o + M * M + 1], far[o + M * M + M], far[o + M * M + M + 1]];
      const near = Math.min(...v.map(Math.abs)) < band;
      for (let k = 0; k < S; k++) for (let j = 0; j < S; j++) {
        let n = ((bk * S + k) * RES + bj * S + j) * RES + bi * S;
        if (near) { for (let i = 0; i < S; i++) vol[n++] = at(bi * S + i, bj * S + j, bk * S + k); continue; }
        const b = j / S, d = k / S, l = (v[0] * (1 - b) + v[2] * b) * (1 - d) + (v[4] * (1 - b) + v[6] * b) * d, r = (v[1] * (1 - b) + v[3] * b) * (1 - d) + (v[5] * (1 - b) + v[7] * b) * d;
        for (let i = 0; i < S; i++) vol[n++] = l + ((r - l) * i) / S;
      }
    }
    if (performance.now() > until) await pause();
  }
  const ends = extent(vol);
  const face = mold.face ? findEyes(vol, [(mold.face[0] - c[0]) * f, (mold.face[1] - c[1]) * f, mold.face[2] * f]) : findEyes(vol);
  return { mold, vol, ...ends, ...face, fit: { c, f } };
}

/** How far down it reaches, and how pale it would look. */
function extent(vol: Float32Array) {
  let low = RES, jelly = 0, face = 0;
  for (let j = 0; j < RES; j++) for (let i = 0; i < RES; i++) { let d = 0; for (let k = 0; k < RES; k++) if (vol[(k * RES + j) * RES + i] < 0) d++; jelly += d; if (d) { face++; low = Math.min(low, j); } }
  if (!face) return { base: -1, dense: 1 };
  const to = (2 * H) / (RES - 1), depth = (jelly / face) * to;
  return { base: -H + (low - 0.5) * to, dense: Math.min(2.6, Math.max(1, (1.333 / depth) ** 0.85)) };
}

/** Distance at any point of a cast. */
export function sample(vol: Float32Array, x: number, y: number, z: number) {
  const s = (RES - 1) / (2 * H);
  const cx = Math.min(H, Math.max(-H, x)), cy = Math.min(H, Math.max(-H, y)), cz = Math.min(H, Math.max(-H, z));
  const u = Math.min(RES - 1.001, (cx + H) * s), v = Math.min(RES - 1.001, (cy + H) * s), w = Math.min(RES - 1.001, (cz + H) * s);
  const i = u | 0, j = v | 0, k = w | 0, a = u - i, b = v - j, c = w - k, n = (k * RES + j) * RES + i, Y = RES, Z = RES * RES;
  const lerp = (p: number, q: number, t: number) => p + (q - p) * t;
  return lerp(
    lerp(lerp(vol[n], vol[n + 1], a), lerp(vol[n + Y], vol[n + Y + 1], a), b),
    lerp(lerp(vol[n + Z], vol[n + Z + 1], a), lerp(vol[n + Z + Y], vol[n + Z + Y + 1], a), b), c,
  ) + Math.hypot(x - cx, y - cy, z - cz);
}

/** Where the front of the shape is at (x, y), and how thick it is there. */
function front(vol: Float32Array, x: number, y: number): [number, number] {
  let z = H, seen = NaN, thick = 0;
  for (; z > -H; z -= 0.03) {
    const d = sample(vol, x, y, z);
    if (d < 0) { if (Number.isNaN(seen)) seen = z; thick += 0.03; } else if (!Number.isNaN(seen)) break;
  }
  return [seen, thick];
}

/** Two matching spots for eyes: level, with enough jelly behind them, near the top middle of the front. */
function findEyes(vol: Float32Array, want?: V3): { eyes: [V3, V3]; eyeR: number } {
  const place = (x: number, y: number, gap: number) => {
    const room = Math.min(0.105, gap * 0.42);
    const [za, ta] = front(vol, x - gap, y), [zb, tb] = front(vol, x + gap, y), t = Math.min(ta, tb);
    if (!(t > 0)) return null;
    const r = Math.min(room, t * 0.36), set = (z: number, th: number) => z - Math.min(r + 0.035, th / 2);
    return { t, skew: Math.abs(za - zb), r, eyes: [[x - gap, y, set(za, ta)], [x + gap, y, set(zb, tb)]] as [V3, V3] };
  };
  if (want) { const e = place(...want); if (e && e.r > 0.04) return { eyes: e.eyes, eyeR: e.r }; }
  let best = -Infinity, out = { eyes: ROUND.eyes, eyeR: 0.08 };
  for (let y = -0.8; y <= 1; y += 0.1) for (let x = -0.7; x <= 0.71; x += 0.1) for (const gap of [0.28, 0.23, 0.18, 0.14]) {
    const e = place(x, y, gap);
    if (!e || e.skew > 0.16 || e.t < 0.2) continue;
    // keep clear of edges: all around each eye must be jelly too
    let deep = 1;
    for (const [ex, ey, ez] of e.eyes) for (const [u, v] of [[0.11, 0], [-0.11, 0], [0, 0.12], [0, -0.12]]) deep = Math.min(deep, -sample(vol, ex + u, ey + v, ez));
    if (deep < 0.01) continue;
    const score = gap * 1.4 + Math.min(deep, 0.14) * 3 + Math.min(e.t, 0.6) * 0.3 - Math.abs(y - 0.25) * 0.45 - Math.abs(x) * 0.5;
    if (score > best) { best = score; out = { eyes: e.eyes, eyeR: e.r }; }
  }
  if (best > -Infinity) return out;
  // nowhere is wide enough for a proper face, so small eyes go where there is most jelly
  for (let y = -0.8; y <= 1; y += 0.07) for (let x = -0.9; x <= 0.91; x += 0.07) for (const gap of [0.12, 0.095, 0.075]) {
    const e = place(x, y, gap); if (!e) continue;
    const deep = Math.min(...e.eyes.map(([ex, ey, ez]) => -sample(vol, ex, ey, ez))), score = Math.min(deep, 0.12) * 4 + gap + Math.min(e.t, 0.5) * 0.4 + y * 0.12 - e.skew - Math.abs(x) * 0.15;
    if (score > best) { best = score; out = { eyes: e.eyes, eyeR: Math.min(e.r, gap * 0.6) }; }
  }
  return out;
}
