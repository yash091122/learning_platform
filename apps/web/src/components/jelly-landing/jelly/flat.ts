// Draws him on PCs without a graphics card. There the real picture would take seconds a frame, so here he is put together
// from pictures that were made with it beforehand (tools/pictures.mjs). Everything else stays the same: the same springs move
// him, stretch him and turn him; only the last step, from where he is to what you see, is this one.
import type { Cast } from './bake';
import { DEEP } from './bake';
import type { Body } from './body';
import { FLAVOURS, type FlavourName } from './flavours';
import { MOLDS, type Mold, type V3 } from './molds';
import book from './pictures.json';
import type { Box, Wall } from './wall';
import { font } from './font';

const { half: HALF, size: SIZE } = book, MIX = book.mix as Record<string, number[][]>, CASTS = book.casts as unknown as Record<string, Omit<Cast, 'vol' | 'mold'>>;
/** The way he is turned in the pictures. */
const TURNED = -0.24;

export interface Strand { from: V3; to: V3; ra: number; rb: number; flavour: FlavourName }
export interface Scene {
  bodies: Body[]; strands: Strand[]; drops: { pos: V3; r: number }[]; wall: Wall;
  /** Pixels to one unit on the wall. */
  far: number;
  /** Where a point is on the screen, and how many pixels one unit is there. */
  see(p: V3): [number, number, number];
}

type Pic = HTMLCanvasElement;
const sheet = (w: number, h = w) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
const clamp = (v: number) => Math.max(0, Math.min(1, v)), soft = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** What a shape is called. Letters and emoji are called what they are. */
const names = new Map(Object.entries(MOLDS).map(([name, mold]) => [mold, name]));
const nameOf = (m: Mold) => m.glyph ?? names.get(m) ?? 'ball';
/** The other flavours are all made from strawberry, and ice is blueberry on another wall. */
const colour = (f: FlavourName) => (f === 'ice' ? 'blueberry' : f);

export class Flat {
  readonly canvas = sheet(2);
  /** Pages may save themselves some work when he is drawn this way. */
  readonly light: boolean = true;
  /** The camera keeps still when the pointer moves, because what is on the page has to stay round what is drawn. */
  protected fixed = false; get steady() { return this.fixed; }
  protected g: CanvasRenderingContext2D;
  protected k = 1; protected w = 1; protected h = 1;
  private masters = new Map<string, Promise<void>>(); private raw = new Map<string, CanvasImageSource>();
  private pics = new Map<string, Pic>(); private shades = new Map<string, Pic>();
  private casts = new Map<string, Cast>();
  /** What colour each was, while it runs into the next. */
  private tints = new WeakMap<Body, { now: FlavourName; was: FlavourName; t: number }>();
  private shown = ''; private last: Box | null = null; private then = 0;

  /** It lies over the other canvas, which goes on catching the pointer. `clear`: there is something to see behind the wall. */
  constructor(under: HTMLCanvasElement, clear = false) { this.g = this.canvas.getContext('2d', { alpha: clear })!; this.canvas.className = under.className; this.canvas.style.pointerEvents = 'none'; this.canvas.ariaHidden = 'true'; under.after(this.canvas); }
  destroy() { this.canvas.remove(); }

  resize(w: number, h: number, k: number) { this.w = w; this.h = h; this.k = k; this.canvas.width = Math.round(w * k); this.canvas.height = Math.round(h * k); this.shown = ''; }

  // ------------------------------------------------------------ pictures

  /** Everything there is to know about a shape, once its picture is here. */
  async cast(mold: Mold): Promise<Cast> {
    const name = nameOf(mold); let c = this.casts.get(name);
    if (!c) this.casts.set(name, (c = { vol: null, mold, ...(CASTS[name] ?? CASTS.ball) }));
    await this.load(name);
    return c;
  }
  private load(name: string) {
    let m = this.masters.get(name);
    if (!m) {
      if (CASTS[name]) { const img = new Image(); img.src = `/jelly/${name}.webp`; m = img.decode().then(() => void this.raw.set(name, img), () => {}); }
      else { this.raw.set(name, candy(name)); m = Promise.resolve(); }
      this.masters.set(name, m);
    }
    return m;
  }

  /** His picture as this, in this flavour. Until it has been loaded he is round. */
  pic(name: string, flavour: FlavourName): Pic | null {
    const f = colour(flavour), key = `${name}|${f}`, had = this.pics.get(key); if (had) return had;
    const img = this.raw.get(name); if (!img) { void this.load(name); return name === 'ball' ? null : this.pic('ball', flavour); }
    const c = sheet(SIZE), g = c.getContext('2d', { willReadFrequently: true })!, mix = MIX[f]; g.drawImage(img, 0, 0, SIZE, SIZE);
    if (mix) {
      const d = g.getImageData(0, 0, SIZE, SIZE), p = d.data, flat = [0, 1, 2].map((i) => Float32Array.from(mix, (m) => m[i]));
      for (let i = 0; i < p.length; i += 4) if (p[i + 3]) {
        const r = p[i] / 255, v = p[i + 1] / 255, b = p[i + 2] / 255, rr = r * r, vv = v * v, bb = b * b;
        for (let n = 0; n < 3; n++) { const m = flat[n]; p[i + n] = 255 * (m[0] + m[1] * r + m[2] * v + m[3] * b + m[4] * rr + m[5] * vv + m[6] * bb + m[7] * r * v + m[8] * v * b + m[9] * b * r + m[10] * rr * r + m[11] * vv * v + m[12] * bb * b); }
      }
      g.putImageData(d, 0, 0);
    }
    this.pics.set(key, c); return c;
  }
  /** Have a picture ready before it is needed. */
  async ready(mold: Mold, flavour: FlavourName) { await this.cast(mold); this.pic(nameOf(mold), flavour); }

  /** His colour in the air behind him. */
  protected shade(f: FlavourName, hex = FLAVOURS[f].jelly) {
    const had = this.shades.get(f); if (had) return had;
    const c = sheet(64), g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [at, a] of [[0, '4a'], [0.35, '38'], [0.7, '12'], [1, '00']] as const) r.addColorStop(at, hex + a);
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); this.shades.set(f, c); return c;
  }

  // ------------------------------------------------------------ every frame

  draw(s: Scene) {
    const { g, k, w, h } = this, t = performance.now(), dt = Math.min(0.1, (t - this.then) / 1000), { wall } = s; this.then = t;
    // only what has changed is drawn again: while the wall stays as it is, that is the part he is in and the part he was in
    const now = this.reach(s), [old, next] = wall.worlds, word = wall.box(next), state = [next.css, next.word?.text, word?.x, word?.y, word?.w].join();
    const part = wall.moving || state !== this.shown || !this.last ? { x: 0, y: 0, w, h } : join(now, this.last);
    this.shown = wall.moving ? '' : state; this.last = now;

    g.setTransform(k, 0, 0, k, 0, 0); g.save(); g.beginPath();
    const x0 = Math.floor(part.x * k) / k, y0 = Math.floor(part.y * k) / k; g.rect(x0, y0, Math.ceil((part.x + part.w - x0) * k) / k, Math.ceil((part.y + part.h - y0) * k) / k); g.clip();
    if (wall.moving) {
      this.world(wall, old);
      const { x, y, r } = wall.wipe, X = w / 2 + x * s.far, Y = h / 2 - y * s.far;
      g.save(); g.beginPath();
      for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, R = r * s.far * (1 + 0.045 * Math.sin(3 * a + r * 0.9) + 0.03 * Math.sin(5 * a - r * 1.3 + 1)); g.lineTo(X + Math.cos(a) * R, Y - Math.sin(a) * R); }
      g.clip(); this.world(wall, next); g.restore();
    } else this.world(wall, next);

    for (const b of s.bodies) if (!b.carded) { const [x, y, u] = s.see(b.at), r = b.scale * u * 1.75; g.globalAlpha = b.born ** 3 * (1 - b.gone); g.drawImage(this.shade(b.flavour), x - r + b.scale * u * 0.16, y - r + b.scale * u * 0.3, 2 * r, 2 * r); g.globalAlpha = 1; }
    for (const n of s.strands) this.strand(n, s);
    const all = [...s.bodies.map((b) => ({ z: b.at[2], draw: () => this.body(b, s, dt) })), ...s.drops.map((d) => ({ z: d.pos[2], draw: () => this.drop(d, s) }))];
    for (const one of all.sort((a, b) => a.z - b.z)) one.draw();
    g.restore();
  }

  /** How strongly the big word is printed. */
  protected printed = 0.93;
  /** The big word, as it is painted on the wall. */
  protected lettering(pic: HTMLCanvasElement): HTMLCanvasElement { return pic; }
  /** The wall itself, without its word. */
  protected ground(css: string) { this.g.fillStyle = css; this.g.fillRect(0, 0, this.w, this.h); }

  private world(wall: Wall, one: Wall['worlds'][number]) {
    const { g } = this, b = wall.box(one); this.ground(one.css);
    if (b && one.word?.pic && b.y < this.h && b.y + b.h > 0) { g.globalAlpha = this.printed; g.drawImage(this.lettering(one.word.pic), b.x, b.y, b.w, b.h); g.globalAlpha = 1; }
  }

  /** The part of the screen that anything of him is in. */
  private reach(s: Scene): Box {
    let x0 = 1e5, y0 = 1e5, x1 = -1e5, y1 = -1e5;
    const add = (p: V3, r: number) => { const [x, y, u] = s.see(p); r *= u; x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); };
    for (const b of s.bodies) add(b.at, Math.max(b.scale * 2.1, b.reach * 1.35) + 0.02);
    for (const d of s.drops) add(d.pos, d.r * 1.6);
    for (const n of s.strands) { add(n.from, n.ra * 1.2); add(n.to, n.rb * 1.2); }
    x0 = Math.max(0, x0); y0 = Math.max(0, y0);
    return { x: x0, y: y0, w: Math.max(0, Math.min(this.w, x1) - x0), h: Math.max(0, Math.min(this.h, y1) - y0) };
  }

  protected body(b: Body, s: Scene, dt: number) {
    const { g, k } = this, [X, Y, u] = s.see(b.at), size = b.scale * u, m = b.m; if (size < 0.5) return;
    // the same stretch and lean as ever, seen from the front. Turning round makes him narrow, but he is never thinner than he is deep.
    const turn = b.yaw.x + b.spin + b.twirl - TURNED, wide = Math.hypot(Math.cos(turn), DEEP * Math.sin(turn)), high = Math.hypot(Math.cos(b.pitch.x), DEEP * Math.sin(b.pitch.x));
    const c = Math.cos(b.roll.x), n = Math.sin(b.roll.x), a = (m[0] * c + m[1] * n) * wide, b1 = (m[3] * c + m[4] * n) * wide, c1 = (-m[0] * n + m[1] * c) * high, d = (-m[3] * n + m[4] * c) * high;
    const put = (pic: Pic | null, alpha: number, by = 1) => { if (!pic || alpha <= 0.01) return; const z = size * by * k; g.globalAlpha = Math.min(1, alpha); g.setTransform(a * z, -b1 * z, -c1 * z, d * z, X * k, Y * k); g.drawImage(pic, -HALF, -HALF, 2 * HALF, 2 * HALF); };

    let tint = this.tints.get(b); if (!tint) this.tints.set(b, (tint = { now: b.flavour, was: b.flavour, t: 1 }));
    if (tint.now !== b.flavour) { tint.was = tint.now; tint.now = b.flavour; tint.t = 0; }
    tint.t = Math.min(1, tint.t + dt * 4);
    // he changes while he is rolled up, so one shape goes into the ball and the other comes out of it
    const name = nameOf((b.morph < 0.5 ? b.from : b.to).mold), ball = name === 'ball' ? 1 : clamp(b.round * 1.1);
    for (const [f, alpha] of tint.t < 1 ? [[tint.was, 1], [tint.now, tint.t]] as const : [[tint.now, 1]] as const) {
      if (ball < 1) put(this.pic(name, f), alpha * (1 - soft(0.6, 0.95, ball)), 1 - 0.3 * ball);
      put(this.pic('ball', f), alpha * soft(0.3, 0.65, ball));
    }
    g.globalAlpha = 1; g.setTransform(k, 0, 0, k, 0, 0);

    const eyes = b.eyes(), r = eyes.r * size; if (r < 0.4 || Math.cos(turn) < 0.1) return; // too small, or round the back
    for (const e of eyes.at) {
      // they sit on the picture, and slide across it a little as he turns
      const p = b.toCast(e), px = p[0] * Math.cos(TURNED) + p[2] * (Math.sin(TURNED) + 0.6 * Math.sin(turn)), py = p[1];
      const x = X + (a * px + c1 * py) * size, y = Y - (b1 * px + d * py) * size, tall = r / (0.76 + 8.24 * b.blink);
      if (b.happy > 0.5) { g.strokeStyle = '#17060b'; g.lineWidth = r * 0.36; g.lineCap = 'round'; g.beginPath(); g.arc(x, y + r * 0.42, r * 0.86, Math.PI * 1.13, Math.PI * 1.87); g.stroke(); continue; }
      g.fillStyle = '#17060b'; g.beginPath(); g.ellipse(x, y, r, tall, b.roll.x * -1, 0, 7); g.fill();
      if (b.blink > 0.4) continue;
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - r * 0.38, y - tall * 0.42, r * 0.34, tall * 0.34, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff8c'; g.beginPath(); g.ellipse(x + r * 0.4, y + tall * 0.34, r * 0.18, tall * 0.18, 0, 0, 7); g.fill();
    }
  }

  private drop(d: Scene['drops'][number], s: Scene) {
    const key = `drop|${colour(s.bodies[0].flavour)}`; let c = this.pics.get(key);
    if (!c) { const ball = this.pic('ball', s.bodies[0].flavour); if (!ball) return; c = sheet(48); const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(ball, 0, 0, 48, 48); this.pics.set(key, c); }
    const [x, y, u] = s.see(d.pos), r = d.r * u * HALF; this.g.drawImage(c, x - r, y - r, 2 * r, 2 * r);
  }

  /** Goo between two of them, thick at one end and thin at the other. */
  private strand(n: Strand, s: Scene) {
    const { g } = this, [x0, y0, u] = s.see(n.from), [x1, y1] = s.see(n.to), a = Math.atan2(y1 - y0, x1 - x0), ra = n.ra * u, rb = n.rb * u, q = Math.PI / 2;
    g.fillStyle = FLAVOURS[n.flavour].jelly; g.globalAlpha = 0.86; g.beginPath(); g.arc(x0, y0, ra, a + q, a - q);
    // it is waisted, like anything sticky that is pulled
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, r = (ra + rb) * 0.02, sx = Math.sin(a), cy = Math.cos(a);
    g.quadraticCurveTo(mx + sx * r, my - cy * r, x1 + sx * rb, y1 - cy * rb); g.arc(x1, y1, rb, a - q, a + q); g.quadraticCurveTo(mx - sx * r, my + cy * r, x0 - sx * ra, y0 + cy * ra);
    g.fill(); g.globalAlpha = 1;
  }
}

const join = (a: Box, b: Box): Box => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };

/** Any other letter or emoji, drawn as a piece of strawberry candy. */
function candy(text: string) {
  const c = sheet(SIZE), g = c.getContext('2d', { willReadFrequently: true })!, mid = SIZE / 2;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${SIZE * 0.66}px ${font.fat}, "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
  const write = (dx = 0, dy = 0) => { g.fillText(text, mid + dx, mid + dy); }, tone = g.createLinearGradient(0, SIZE * 0.15, 0, SIZE * 0.85); tone.addColorStop(0, '#d52a52'); tone.addColorStop(1, '#ff4a66');
  g.fillStyle = tone; write(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.45; g.fillRect(0, 0, SIZE, SIZE);
  return c;
}
