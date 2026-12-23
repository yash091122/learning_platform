// The wall far behind him: one plain colour with a word printed on it. When the theme changes, the new colour
// spreads out from behind him like something spilled, and the new word is already printed on it.
import gsap from 'gsap';
import { BLANK, FLAVOURS, linear, type FlavourName } from './flavours';
import type { V3 } from './molds';
import { font } from './font';

/** A box on the screen, in CSS pixels. */
export interface Box { x: number; y: number; w: number; h: number }
export type Where = () => Box | null;
interface Print { tex: WebGLTexture | null; /** The word itself, for when there is no graphics card. */ pic: HTMLCanvasElement | null; w: number; h: number; text: string; used: number }
export interface World { css: string; milk: V3; ink: V3; word: Print | null; where: Where }

const nowhere: Where = () => null;

export class Wall {
  static get font() { return font.fat; }
  /** The one that was, and the one that is. */
  worlds: [World, World];
  private prints = new Map<string, Print>(); private clock = 0;
  /** How wide a word is printed, in dots. The stage sets it to what the screen can show. */
  most = 2200;
  /** Where the newest world starts, how far it has got, and how hard its edge bends what it passes. */
  readonly wipe = { x: 0, y: 0, r: 99, ring: 0 };

  constructor(private gl: WebGL2RenderingContext | null) {
    const w = (): World => ({ css: BLANK, milk: linear(BLANK), ink: linear(BLANK), word: null, where: nowhere });
    this.worlds = [w(), w()];
  }

  get moving() { return this.wipe.r < 99; }
  private next: (() => void) | null = null;

  /** Change the colour and the word. `from` is where on the wall it starts, `reach` how far it has to go, `slow` how much longer than in the opening it may take. */
  turn(flavour: FlavourName, text: string, where: Where, tall: boolean, from: [number, number], reach: number, still: boolean, slow: number) {
    const w = this.wipe;
    if (this.moving && !still) {
      if (!this.next) { gsap.killTweensOf(w); gsap.to(w, { r: Math.max(reach, w.r), ring: 0, duration: 0.14 * slow * slow, ease: slow > 1 ? 'sine.inOut' : 'power1.in', onComplete: () => { w.r = 99; const go = this.next; this.next = null; go?.(); } }); }
      this.next = () => this.turn(flavour, text, where, tall, from, reach, still, slow); return;
    }
    const f = FLAVOURS[flavour];
    this.worlds = [this.worlds[1], { css: f.milk, milk: linear(f.milk), ink: linear(f.word), word: text.trim() ? this.print(text, tall) : null, where }];
    gsap.killTweensOf(w);
    if (still) { w.r = 99; w.ring = 0; return; }
    w.x = from[0]; w.y = from[1]; w.r = 0.2; w.ring = 1;
    gsap.to(w, { r: reach, duration: 0.85 * slow, ease: slow > 1 ? 'power1.inOut' : 'power2.inOut', onComplete: () => { w.r = 99; } });
    gsap.to(w, { ring: 0, duration: 0.3 * slow, delay: 0.55 * slow, ease: 'power1.in' });
  }

  private canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
  private keep(key: string, c: HTMLCanvasElement, text: string): Print {
    const gl = this.gl, tex = gl && gl.createTexture()!;
    if (gl) {
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    }
    const print: Print = { tex, pic: gl ? null : c, w: c.width, h: c.height, text, used: ++this.clock };
    this.prints.set(key, print);
    const busy = new Set([this.worlds[0].word, this.worlds[1].word, print]), old = [...this.prints].filter(([, p]) => !busy.has(p)).sort((a, b) => a[1].used - b[1].used);
    while (this.prints.size > 26 && old.length) { const [k, p] = old.shift()!; gl?.deleteTexture(p.tex); this.prints.delete(k); }
    return print;
  }

  /** A word, as large as it is ever needed. Long names take two lines on a tall screen. */
  print(text: string, tall: boolean): Print {
    const key = `${text}|${tall}|${this.most}`, had = this.prints.get(key); if (had) { had.used = ++this.clock; return had; }
    const c = this.canvas(8, 8), g = c.getContext('2d', { willReadFrequently: true })!, font = (px: number) => { g.font = `${px}px ${Wall.font}, system-ui, sans-serif`; };
    const lines = tall && text.length > 9 ? halves(text) : [text], leap = 0.86;
    const span = (t: string) => { const m = g.measureText(t); return m.actualBoundingBoxLeft + m.actualBoundingBoxRight; };
    font(200);
    const size = Math.min((200 * this.most) / Math.max(...lines.map(span), 1), this.most * 0.36); font(size);
    const pad = 20, all = lines.map((t) => g.measureText(t)), up = all[0].actualBoundingBoxAscent;
    c.width = Math.ceil(Math.max(...lines.map(span))) + pad * 2;
    c.height = Math.ceil(up + all[all.length - 1].actualBoundingBoxDescent + (lines.length - 1) * size * leap) + pad * 2;
    font(size); g.fillStyle = '#fff';
    lines.forEach((t, i) => g.fillText(t, (c.width - span(t)) / 2 + all[i].actualBoundingBoxLeft, pad + up + i * size * leap));
    return this.keep(key, c, text);
  }

  /** Where on the screen the word of a world is printed. */
  box({ word: p, where }: World): Box | null {
    const b = p && where(); if (!p || !b || b.w < 1 || b.h < 1) return null;
    const w = Math.min(b.w, (b.h * p.w) / p.h), h = (w * p.h) / p.w;
    return { x: b.x + (b.w - w) / 2, y: b.y + (b.h - h) / 2, w, h };
  }
  /** From now on without the graphics card. */
  leave(tall: boolean) { this.gl = null; this.prints.clear(); for (const w of this.worlds) if (w.word) w.word = this.print(w.word.text, tall); }

  /** Hand everything to the picture. `unit` is how many pixels one step along the wall covers. */
  show(u: Record<string, WebGLUniformLocation | null>, unit: number, W: number, H: number) {
    const gl = this.gl!, [a, b] = this.worlds;
    const all = [a, b].map((w) => { const r = this.box(w); return r ? [(r.x + r.w / 2 - W / 2) / unit, (H / 2 - r.y - r.h / 2) / unit, r.w / 2 / unit, r.h / 2 / unit, (w.word!.w * unit) / r.w] : [0, 0, 1e-3, 1e-3, 1]; });
    [a.word, b.word].forEach((p, i) => {
      gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, p?.tex ?? null); gl.uniform1i(u[`uW${i}`], 1 + i);
      const [x, y, hw, hh] = all[i]; gl.uniform4f(u[`uR${i}`], p ? x : 1e4, y, hw, hh);
    });
    gl.uniform2f(u.uD, all[0][4], all[1][4]);
    gl.uniform3fv(u.uM0, a.milk); gl.uniform3fv(u.uI0, a.ink); gl.uniform3fv(u.uM1, b.milk); gl.uniform3fv(u.uI1, b.ink);
    const w = this.wipe; gl.uniform4f(u.uWipe, w.x, w.y, w.r, w.ring);
  }

  destroy() { gsap.killTweensOf(this.wipe); }
}

/** Break a name into two lines of about the same length. */
function halves(text: string) {
  const w = text.split(' '); let best = [text], n = Infinity;
  for (let i = 1; i < w.length; i++) { const two = [w.slice(0, i).join(' '), w.slice(i).join(' ')], long = Math.max(...two.map((t) => t.length)); if (long < n) { n = long; best = two; } }
  return best;
}
