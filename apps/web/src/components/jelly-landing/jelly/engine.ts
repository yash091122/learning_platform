// The stage. Owns the WebGL picture, the bodies of jelly floating in it, the pointer, and the moves:
// changing shape, coming apart, joining. Knows nothing about React. The page tells it where on the screen
// everybody belongs; how they get there is decided here.
import gsap from 'gsap';
import { castMold, castWith, RES, ROUND, type Cast } from './bake';
import { Body, BUBBLES } from './body';
import type { Flat } from './flat';
import type { Photo } from './particles';
import { BLANK, FLAVOURS, linear, soak, type Flavour, type FlavourName } from './flavours';
import type { Mold, V3 } from './molds';
import { ATLAS, BRIDGES, FS, FS_POST, FS_SMALL, MAX, STRIDE, VS, WALL } from './shader';
import { sound } from './sound';
import { Wall, type Where } from './wall';

export const CORE = 'jellico';
export const MAX_HELPERS = MAX - 2;

export interface StageEvents {
  /** Just before every frame: the moment to say where everybody belongs. */
  frame?(): void;
  /** A body was tapped. */
  tap(id: string): void;
  /** A piece was pulled off him by hand. */
  pinch(id: string): void;
  /** A piece was dropped back on him by hand. */
  returned(id: string): void;
  /** This graphics card will not draw him after all. */
  broken(e: unknown): void;
}
export interface Look { id: string; mold: Mold; flavour: FlavourName }
/** A place on the screen: its middle, and how wide whoever floats there is. `z` is how far in front of the others, `push` how fast a hand is moving the place sideways. */
export interface Spot { x: number; y: number; wide: number; z?: number; push?: number; /** It is fixed to the page: whoever floats there scrolls along with it. */ rides?: boolean; /** Out of the student's head: how far it has come (0 to 1), and where on the screen it sets out. */ born?: number; brain?: [number, number] }
/** What somebody in the row is called, by how many places to the right of him they stand. */
export const inRow = (k: number) => (k ? `row${k}` : CORE);

interface Bridge { a: Body; b: Body | null; inner: V3; tip: V3; ra: number; rb: number; k: number }
interface Drop { pos: V3; vel: V3; far: number; turn: number; tilt: number; pace: number; size: number }
interface Ripple { at: V3; t: number; amp: number }
interface Grab { body: Body; anchor: V3; normal: V3; start: V3; tip: V3; tipV: V3; to: V3; id: number; moved: number; t: number; x: number; y: number; carry: boolean; fling: V3 }

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
/** Turn an offset in the plane of the screen. */
const swing = (o: V3, a: number, k = 1): V3 => [(o[0] * Math.cos(a) - o[1] * Math.sin(a)) * k, (o[0] * Math.sin(a) + o[1] * Math.cos(a)) * k, o[2] * k];

/** How big the loose drops are, next to him. */
const DROPS = [0.085, 0.05, 0.065, 0.036, 0.045];
const TAN = 0.3153;                       // half the view angle, upright
const DIST = 7.4;                         // how far away we stand
const LAMP = unit([-0.46, 0.8, -0.34]);   // high, behind and to the left, so the light comes through him towards you
const easeOut = gsap.parseEase('back.out(1.35)'), easeIn = gsap.parseEase('back.in(1.1)'), easeInOut = gsap.parseEase('back.inOut(1.15)');

/** Graphics "cards" that are really the processor. They can show him, but not move him. */
const PRETEND = /swiftshader|llvmpipe|softpipe|software|basic render|warp/i;

/** What he is made of. */
export type Coat = 'jelly' | 'fur' | 'dots';

export class Stage {
  readonly bodies: Body[] = [];
  private gl!: WebGL2RenderingContext; private wall!: Wall;
  private main: Program | null = null; private post!: Program; private coming: (() => void) | null = null;
  private wakes!: () => void; private fills!: () => void;
  /** He can be seen. */
  readonly awake = new Promise<void>((done) => { this.wakes = done; });
  /** Everything else can be seen too: his shapes, his pieces, the word behind him. */
  readonly whole = new Promise<void>((done) => { this.fills = done; });
  private vol!: WebGLTexture; private ubo!: WebGLBuffer; private fbo!: WebGLFramebuffer; private target!: WebGLTexture;
  private block = new Float32Array((STRIDE * MAX + BUBBLES * MAX) * 4);
  private slots: (Cast | null)[] = Array(ATLAS[0] * ATLAS[1] * ATLAS[2]).fill(null); private used: number[] = this.slots.map(() => 0); private clock = 0;
  private bridges: Bridge[] = []; private drops: Drop[] = []; private ripples: Ripple[] = []; private shock = 0;
  private eye: V3 = [0, 0, DIST]; private rt: V3 = [1, 0, 0]; private up: V3 = [0, 1, 0]; private fw: V3 = [0, 0, -1];
  private w = 1; private h = 1; private undrawn = 99; private frames = 0; private spent = 0; private late = 0; private before = 0; private vain = 0; private cap = 0; private ceiling = 1; private raised = false; private started = performance.now(); private acc = 0; private time = 0;
  private ptr = { x: 0.5, y: 0.45, seen: -9, lx: 0.5, ly: 0.5 };
  private grab: Grab | null = null; private press = { at: [0, 0, 0] as V3, r: 0, depth: 0, n: [0, 0, 1] as V3 };
  private spots = new Map<string, Spot>(); private tags = new Map<string, HTMLElement>(); private tweens = new Map<Body, gsap.core.Timeline>();
  private gaze: 'pointer' | 'prompt' | Body | [number, number] = 'pointer'; private glance = { t: 0, x: 0, y: 0 };
  /** The light he stands in. */
  private milk: V3 = linear(BLANK);
  private leaving = new Map<Body, Promise<void>>(); private act = 0; private asked = new WeakMap<Body, number>();
  /** How much of him stays behind when he comes apart, and into how many. */
  private kept = 1; private sent = 1;
  private off: (() => void)[] = []; private lost = false; private touched = -9; private rolled = -9;
  calm = false;
  /** How long changes take, next to the opening. The page sets it higher, so there is time to watch them. */
  tempo = 1;
  /** While he is busy performing, hands off. */
  locked = false;
  /** Where loose pieces and drops may float, in pixels. */
  yard = { left: 0, top: 0, right: 1, bottom: 9e3 };

  /** Find out what this PC can do, and build the stage that suits it. Add ?light to the address to see the one for PCs without a graphics card. */
  static async open(canvas: HTMLCanvasElement, on: StageEvents, coat: Coat = 'jelly', photo?: Photo) {
    if (coat === 'fur') return new Stage(canvas, on, null, new (await import('./fur')).Fur(canvas));
    if (coat === 'dots') {
      const dots = new (await import('./particles')).Particles(canvas, photo); if (dots.able) return new Stage(canvas, on, null, dots);
      dots.destroy(); return new Stage(canvas, on, null, new (await import('./flat')).Flat(canvas));
    }
    const light = new URLSearchParams(location.search).has('light'), gl = light ? null : canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
    const info = gl?.getExtension('WEBGL_debug_renderer_info'), card = info ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    if (gl && !PRETEND.test(card)) return new Stage(canvas, on, gl, null, /intel|mali|adreno|powervr/i.test(card) ? 0.7 : 1);
    return new Stage(canvas, on, null, new (await import('./flat')).Flat(canvas));
  }

  constructor(private canvas: HTMLCanvasElement, private on: StageEvents, gl: WebGL2RenderingContext | null, private flat: Flat | null = null, private quality = 1) {
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (gl) { this.gl = gl; this.build(); } else this.lighten(flat!);
    const core = new Body(CORE, ROUND);
    this.paint(core, 'strawberry');
    this.bodies.push(core);
    this.listen(); this.resize();
    for (let i = 0; i < 5; i++) this.drops.push({ pos: [0, 0, 0], vel: [0, 0, 0], far: [1.32, 1.5, 1.24, 1.62, 1.4][i], turn: i * 2.4, tilt: [0.5, -0.8, 0.15, 0.9, -0.3][i], pace: [0.21, 0.15, -0.18, 0.12, 0.25][i], size: 0 });
    gsap.ticker.add(this.frame);
  }

  /** Coming apart and coming home are slowed down too, but not as much: they have a long way to go. */
  private get easy() { return 1 + (this.tempo - 1) * 0.5; }
  get core() { return this.bodies[0]; }
  get helpers() { return this.bodies.length - 1; }
  /** Seconds since anybody last touched him. */
  get idleFor() { return this.grab ? 0 : this.time - this.touched; }
  find(id: string) { return this.bodies.find((b) => b.id === id); }

  destroy() {
    gsap.ticker.remove(this.frame);
    this.off.forEach((f) => f()); this.wall.destroy(); if (this.flat) { this.flat.destroy(); castWith(null); }
    for (const t of this.tweens.values()) t.kill();
    gsap.killTweensOf([...this.bodies, ...this.bridges, ...this.drops, this.press, this.milk]);
  }

  // ================================================================ without a graphics card

  /** From here on he is put together from pictures. */
  private lighten(flat: Flat) {
    if (flat.light) document.documentElement.classList.add('light'); this.flat = flat; castWith((m) => flat.cast(m)); this.coming = null;
    if (this.wall) this.wall.leave(this.w / this.h < 0.8); else this.wall = new Wall(null);
    void Promise.all([flat.ready(ROUND.mold, 'strawberry'), ...this.bodies.map((b) => flat.ready(b.to.mold, b.flavour))]).then(() => { this.wakes(); this.fills(); });
  }
  /** The card turns out not to be up to it, or has gone. Change over while he is moving. */
  private switching = false;
  private async giveUp(why: string) {
    if (this.flat || this.switching) return; this.switching = true;
    try {
      const { Flat } = await import('./flat'); console.info(`Jellico: drawn the light way from now on (${why}).`);
      const gl = this.gl; this.lost = false; this.quality = this.ceiling = 1; this.lighten(new Flat(this.canvas)); this.resize();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch (e) { this.lost = true; this.on.broken(e); }
  }

  // ================================================================ GL

  private build() {
    const gl = this.gl, aside = gl.getExtension('KHR_parallel_shader_compile');
    // On a first visit the full picture takes a second or so to build. That is done on the side, and a small one
    // which can only show him by himself stands in for it. Later the browser remembers both.
    const post = begin(gl, VS, FS_POST), small = aside ? begin(gl, VS, FS_SMALL) : null, full = begin(gl, VS, FS), there = (p: WebGLProgram) => gl.getProgramParameter(p, aside!.COMPLETION_STATUS_KHR) as boolean;
    const use = (p: WebGLProgram) => { this.main = finish(gl, p); gl.uniformBlockBinding(p, gl.getUniformBlockIndex(p, 'Jelly'), 0); this.wakes(); };
    this.main = null; this.post = finish(gl, post);
    this.coming = () => {
      if (!small || there(full)) { this.coming = null; use(full); if (small) gl.deleteProgram(small); this.frames = this.spent = 0; this.fills(); }
      else if (performance.now() - this.started > 9000) void this.giveUp('its picture took too long to build');
      else if (!this.main && there(small)) use(small);
    };
    gl.bindVertexArray(gl.createVertexArray());
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    this.vol = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, this.vol);
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R16F, RES * ATLAS[0], RES * ATLAS[1], RES * ATLAS[2]);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, p, gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, p, gl.CLAMP_TO_EDGE);
    this.slots.fill(null);

    this.ubo = gl.createBuffer()!;
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferData(gl.UNIFORM_BUFFER, this.block.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo);
    this.fbo = gl.createFramebuffer()!; this.target = gl.createTexture()!;
    this.wall = new Wall(gl);
  }

  private slotOf(c: Cast) {
    if (!c.vol || this.flat) return -1;
    let s = this.slots.indexOf(c);
    if (s < 0) {
      const busy = new Set(this.bodies.flatMap((b) => [b.fromSlot, b.toSlot]));
      s = 0; let oldest = Infinity;
      for (let i = 0; i < this.slots.length; i++) if (!busy.has(i) && this.used[i] < oldest) { oldest = this.used[i]; s = i; }
      this.slots[s] = c;
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, this.vol);
      gl.texSubImage3D(gl.TEXTURE_3D, 0, (s & 3) * RES, ((s >> 2) & 3) * RES, (s >> 4) * RES, RES, RES, RES, gl.RED, gl.FLOAT, c.vol);
    }
    this.used[s] = ++this.clock;
    return s;
  }

  private resize = () => {
    const r = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
    this.undrawn = 1e3; // a canvas of a new size is empty: draw it with the next frame, whatever the pace
    if (this.flat) { this.flat.resize(this.w, this.h, Math.min(devicePixelRatio || 1, 1.5) * this.quality); this.wall.most = Math.max(900, Math.min(1500, Math.ceil(this.w / 300) * 300)); return; }
    let k = Math.min(devicePixelRatio || 1, 2) * this.quality;
    const most = 2.9e6; if (this.w * this.h * k * k > most) k = Math.sqrt(most / (this.w * this.h));
    const W = Math.max(2, Math.round(this.w * k)), Hh = Math.max(2, Math.round(this.h * k));
    if (this.canvas.width !== W || this.canvas.height !== Hh) { this.canvas.width = W; this.canvas.height = Hh; }
    // in steps, so that a window being dragged larger does not have every word printed anew
    const fine = Math.min(devicePixelRatio || 1, 2, Math.sqrt(most / (this.w * this.h)));
    this.wall.most = Math.min(2200, Math.max(900, Math.ceil((Math.min(this.w, 1360) * fine * 1.04) / 300) * 300));
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.target);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, Hh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.target, 0);
  };

  // ================================================================ places

  /** Pixels to one unit of the world, where he floats. */
  get unit() { return this.h / (2 * DIST * TAN); }
  private world(x: number, y: number, z: number): V3 { const k = (DIST - z) / DIST / this.unit; return [(x - this.w / 2) * k, (this.h / 2 - y) * k, z]; }

  /** The page is being scrolled back up: whoever comes in now comes from below, and whoever goes leaves upwards. */
  upward = false;
  /** Say where on the screen somebody belongs. It may be said before he exists. */
  place(id: string, spot: Spot) { this.spots.set(id, spot); }
  private settleSpots() {
    for (const b of this.bodies) {
      const s = this.spots.get(b.id), core = this.core;
      if (s) {
        if (b === core || b.thought) { b.born = s.born ?? Math.min(1, b.born + 0.03); b.brain = s.brain ?? b.brain; }
        const far = (DIST - (s.z ?? 0)) / DIST / this.unit;
        const was = b.home; b.home = this.world(s.x, s.y, s.z ?? 0); if (s.rides && !b.path && !b.fresh) for (const i of [0, 1]) b.pos[i] += (b.home[i] - was[i]) * 0.9;
        b.carded = !!s.rides && !b.path; b.size = (s.wide / 2) * far; b.along = (s.push ?? 0) * far;
        if (b.fresh) { b.fresh = false; b.path = null; b.pos = [...b.home]; b.vel = [0, 0, 0]; }
      }
      else if (b.off) { b.home = [core.home[0] + b.off[0], core.home[1] + b.off[1], b.off[2]]; b.size = core.size; }
    }
  }
  /** Keep an element just under a body. */
  tag(id: string, el: HTMLElement | null) { if (el) this.tags.set(id, el); else this.tags.delete(id); }

  /** A new theme: the colour of everything behind him, and the word on it. */
  theme(flavour: Flavour, text: string, where: Where) {
    const m = linear(flavour.milk), k = (DIST + WALL) / DIST, [x, y] = this.core.at, hw = (this.w / 2 / this.unit) * k, hh = (this.h / 2 / this.unit) * k;
    gsap.to(this.milk, { 0: m[0], 1: m[1], 2: m[2], duration: this.calm ? 0 : 0.7 * this.tempo, ease: 'sine.inOut', overwrite: true });
    this.wall.turn(flavour, text, where, this.w / this.h < 0.8, [x * k, y * k], (Math.hypot(hw + Math.abs(x * k), hh + Math.abs(y * k)) + 0.4) * 1.1, this.calm, this.tempo);
  }
  /** Have a word printed before it is needed. */
  ready(text: string) { this.wall.print(text, this.w / this.h < 0.8); }
  /** Have a shape made before it is needed. */
  async prepare(mold: Mold, flavour: FlavourName) { await (this.flat ? this.flat.ready(mold, flavour) : castMold(mold)); }

  private aimCamera() {
    const live = this.calm || this.flat?.steady ? 0 : 1, yaw = (this.ptr.lx - 0.5) * 0.11 * live, pitch = (this.ptr.ly - 0.5) * 0.06 * live;
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
    this.fw = [-sy * cp, -sp, -cy * cp]; this.rt = [cy, 0, -sy]; this.up = cross(this.rt, this.fw);
    this.eye = [-this.fw[0] * DIST, -this.fw[1] * DIST, -this.fw[2] * DIST];
  }
  private ray(px: number, py: number): V3 {
    const x = (px / this.w) * 2 - 1, y = 1 - (py / this.h) * 2, tx = (TAN * this.w) / this.h;
    return unit([this.fw[0] + this.rt[0] * x * tx + this.up[0] * y * TAN, this.fw[1] + this.rt[1] * x * tx + this.up[1] * y * TAN, this.fw[2] + this.rt[2] * x * tx + this.up[2] * y * TAN]);
  }
  private project(p: V3): [number, number] {
    const v = sub(p, this.eye), z = Math.max(dot(v, this.fw), 0.1), tx = (TAN * this.w) / this.h;
    return [((dot(v, this.rt) / z / tx + 1) / 2) * this.w, ((1 - dot(v, this.up) / z / TAN) / 2) * this.h];
  }

  private pick(px: number, py: number): { body: Body; at: V3; normal: V3 } | null {
    const d = this.ray(px, py), o = this.eye;
    let best: { body: Body; t: number } | null = null;
    for (const b of this.bodies) {
      const q = sub(o, b.at), k = dot(q, d), h = k * k - dot(q, q) + b.reach * b.reach;
      if (h < 0) continue;
      let t = Math.max(0, -k - Math.sqrt(h)); const end = -k + Math.sqrt(h);
      for (let i = 0; i < 60 && t < end; i++) { const s = b.distance(add(o, d, t)); if (s < 0.004) { if (!best || t < best.t) best = { body: b, t }; break; } t += s * 0.9; }
    }
    if (!best) return null;
    const p = add(o, d, best.t), e = 0.03, b = best.body, f = (v: V3) => b.distance(add(p, v));
    return { body: b, at: p, normal: unit([f([e, 0, 0]) - f([-e, 0, 0]), f([0, e, 0]) - f([0, -e, 0]), f([0, 0, e]) - f([0, 0, -e])]) };
  }

  // ================================================================ pointer

  private listen() {
    const c = this.canvas;
    const bind = (t: EventTarget, k: string, f: (e: never) => void, o?: AddEventListenerOptions) => { t.addEventListener(k, f as EventListener, o); this.off.push(() => t.removeEventListener(k, f as EventListener, o)); };
    const ro = new ResizeObserver(() => this.resize()); ro.observe(c); this.off.push(() => ro.disconnect());
    bind(window, 'pointermove', this.move, { passive: true });
    bind(c, 'pointerdown', this.down); bind(window, 'pointerup', this.lift); bind(window, 'pointercancel', this.lift);
    bind(c, 'webglcontextlost', (e: Event) => { if (this.flat) return; e.preventDefault(); this.lost = true; setTimeout(() => { if (this.lost) void this.giveUp('the card went away'); }, 3000); });
    bind(c, 'webglcontextrestored', () => {
      if (this.flat) return;
      this.build(); this.resize(); this.lost = false;
      for (const b of this.bodies) { b.fromSlot = this.slotOf(b.from); b.toSlot = this.slotOf(b.to); }
      dispatchEvent(new Event('jellico:again'));
    });
  }

  private at(e: PointerEvent) { const r = this.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; }
  /** The pointer, on an upright plane facing the camera through a point. */
  private onPlane(px: number, py: number, through: V3): V3 { const d = this.ray(px, py), t = dot(sub(through, this.eye), this.fw) / dot(d, this.fw); return add(this.eye, d, t); }

  private move = (e: PointerEvent) => {
    const [x, y] = this.at(e), dx = x - this.ptr.x * this.w, dy = y - this.ptr.y * this.h;
    this.ptr.x = x / this.w; this.ptr.y = y / this.h; this.ptr.seen = this.time;
    if (this.grab && e.pointerId === this.grab.id) {
      const g = this.grab, to = this.onPlane(x, y, g.start);
      g.fling = [(g.fling[0] + (to[0] - g.to[0]) * 60) / 2, (g.fling[1] + (to[1] - g.to[1]) * 60) / 2, 0];
      g.to = to; g.moved = Math.max(g.moved, Math.hypot(x - g.x, y - g.y));
      return;
    }
    const bare = e.target === this.canvas;
    if (!(bare || (e.target as Element).closest?.('[data-clear]')) || e.pointerType === 'touch' || this.locked) return;
    const hit = this.pick(x, y), speed = Math.hypot(dx, dy);
    if (bare) this.canvas.style.cursor = hit ? 'grab' : '';
    if (hit && (hit.body.mood === 'calm' || hit.body.mood === 'love')) hit.body.feel('love', 1); // he likes to be stroked
    // brushing past sets him trembling, and drifting a little
    if (hit && speed > 5) { const k = Math.min(speed, 40) / speed; hit.body.knock(hit.body.toRound(hit.at), [dx * k * 0.008, -dy * k * 0.008, -0.03], 0.6); hit.body.vel[0] += dx * k * 0.004; hit.body.vel[1] -= dy * k * 0.004; }
  };

  private down = (e: PointerEvent) => {
    if (e.button !== 0 || this.grab || this.locked) return;
    const [x, y] = this.at(e); this.ptr.x = x / this.w; this.ptr.y = y / this.h; this.ptr.seen = this.time;
    const hit = this.pick(x, y);
    sound.wake();
    if (!hit || hit.body.path || this.leaving.has(hit.body)) return;
    this.touched = this.time;
    e.preventDefault();
    this.canvas.setPointerCapture(e.pointerId); this.canvas.style.cursor = 'grabbing';
    const b = hit.body;
    this.grab = { body: b, anchor: b.toCast(b.toRound(hit.at)), normal: hit.normal, start: hit.at, tip: [...hit.at], tipV: [0, 0, 0], to: [...hit.at], id: e.pointerId, moved: 0, t: this.time, x, y, carry: false, fling: [0, 0, 0] };
    b.knock(b.toRound(hit.at), [-hit.normal[0] * 0.8, -hit.normal[1] * 0.8, -hit.normal[2] * 0.8]);
    this.ripple(hit.at, 0.02 * b.scale);
    this.press = { at: hit.at, n: hit.normal, r: 0.2 * Math.max(b.scale, 0.5), depth: 0 };
    gsap.to(this.press, { depth: this.press.r * 0.85, duration: 0.16, ease: 'power2.out' });
    sound.poke(b.scale);
  };

  private lift = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') { this.ptr.x = 0.5; this.ptr.y = 0.45; this.ptr.seen = -9; } // a lifted finger is nowhere
    const g = this.grab; if (!g || e.pointerId !== g.id) return;
    this.grab = null; this.canvas.style.cursor = ''; this.touched = this.time;
    const b = g.body;
    if (g.carry) { this.letGo(b, g.fling); return; }
    b.pull = null;
    gsap.to(this.press, { depth: 0, duration: 0.2, ease: 'power2.out' });
    if (g.moved < 7) { if (e.type !== 'pointercancel' && this.time - g.t < 0.4) { b.feel('wink', 1.1); this.on.tap(b.id); } }
    else { b.feel('joy', 1); sound.boing(Math.min(1, len(sub(g.tip, g.start))), b.scale); }
    this.recoil(g);
  };

  /** The pulled-out nose of jelly snaps back. */
  private recoil(g: Grab) {
    const n = this.bridges.find((s) => !s.b && s.a === g.body); if (!n) return;
    gsap.to(n, { ra: 0.02, rb: 0.02, duration: 0.24, ease: 'power2.in', onUpdate: () => { const a = g.body.toWorld(g.anchor); for (let i = 0; i < 3; i++) n.tip[i] += (a[i] - n.tip[i]) * 0.34; }, onComplete: () => this.snap(n) });
  }

  private pulling(dt: number) {
    const g = this.grab; if (!g) return;
    const b = g.body;
    if (g.carry) { g.to = this.onPlane(this.ptr.x * this.w, this.ptr.y * this.h, g.start); b.held = [...g.to]; return; }
    const root = b.toWorld(g.anchor), far = len(sub(g.to, root)), s = b.scale;
    for (let i = 0; i < 3; i++) { g.tipV[i] += ((g.to[i] - g.tip[i]) * 900 - g.tipV[i] * 46) * dt; g.tip[i] += g.tipV[i] * dt; }
    // a press that does not move is a dent; once it moves it becomes a pull
    const pullness = clamp((far - 0.06) / 0.22);
    b.pull = { at: root, to: g.to, grip: 0.62 * Math.max(0.15, pullness) };
    this.press.at = root;
    if (pullness > 0.6) this.press.depth *= Math.exp(-dt * 16);
    const out = len(sub(g.tip, root));
    let n = this.bridges.find((q) => !q.b && q.a === b);
    if (out > 0.1 && !n && pullness > 0.2) this.bridges.push((n = { a: b, b: null, inner: [0, 0, 0], tip: g.tip, ra: 0.05, rb: 0.05, k: 0.3 * s }));
    if (n) {
      const c = g.anchor, l = Math.hypot(...c) || 1, deep = Math.max(0.3, 1 - 0.34 / l), t = Math.min(1, out / (1.3 * s));
      n.inner = b.toWorld([c[0] * deep, c[1] * deep, c[2] * deep]); n.tip = [...g.tip];
      const ease = Math.min(1, out / (0.35 * s));
      n.ra = s * (0.36 - 0.12 * t) * ease; n.rb = s * (0.24 - 0.1 * t) * ease; n.k = s * (0.42 - 0.16 * t);
      sound.stretch(t);
    }
    const half = this.w / 2 / this.unit; // a thumb on a small screen cannot pull as far
    if (b !== this.core) { if (b.off && far > 0.6 * s + 0.1) { g.carry = true; b.pull = null; b.vel = [0, 0, 0]; if (n) this.snap(n); sound.pop(s); this.press.depth = 0; } }
    else if (far > Math.min(1.35, half * 0.6) && this.helpers < MAX_HELPERS && this.bodies.every((o) => o === b || o.off)) this.pinchOff(g, n);
    else if (far > Math.min(2, half * 0.85)) { this.grab = null; b.pull = null; this.recoil(g); this.canvas.style.cursor = ''; gsap.to(this.press, { depth: 0, duration: 0.2 }); sound.boing(1, s); }
  }

  /** Pulled too far: a piece comes away in the hand. */
  private pinchOff(g: Grab, nose?: Bridge) {
    const core = this.core, id = `h${Date.now().toString(36)}${Math.floor(Math.random() * 1e3)}`;
    core.pull = null; if (nose) this.snap(nose); this.press.depth = 0;
    const child = this.spawn(id, [...g.tip], 0.2);
    child.off = sub(g.tip, core.home); child.held = [...g.to];
    this.strand(core, child, 0.2, 0.17, 0.42);
    this.grab = { ...g, body: child, carry: true, moved: 99 };
    const away = unit(sub(core.at, g.tip));
    core.knock([-away[0] * 0.8, -away[1] * 0.8, -away[2] * 0.8], [away[0] * 2.6, away[1] * 1.4, away[2] * 2.6]);
    core.vel[0] += away[0] * 2.2; core.vel[1] += away[1] * 2.2;
    child.shiver(3); sound.pop(0.5);
    this.share();
    this.on.pinch(id);
  }

  private letGo(b: Body, fling: V3) {
    b.held = null;
    const core = this.core, x = b.pos[0] - core.pos[0], y = b.pos[1] - core.pos[1];
    if (Math.hypot(x, y) < core.scale * 0.6) { this.on.returned(b.id); return; }
    b.off = [b.pos[0] - core.home[0] + clamp(fling[0] * 0.06, -0.6, 0.6), b.pos[1] - core.home[1] + clamp(fling[1] * 0.06, -0.6, 0.6), 0.55];
    b.vel = [clamp(fling[0] * 0.3, -3, 3), clamp(fling[1] * 0.3, -3, 3), 0];
  }

  /** Loose pieces push each other aside, and stay where they can be seen. */
  private jostle(dt: number) {
    const core = this.core, out = this.bodies.filter((b) => b.off && !b.held && !this.leaving.has(b)); if (!out.length) return;
    const { left, top, right, bottom } = this.yard, [x0, y1] = this.world(left, top, 0.55), [x1, y0] = this.world(right, bottom, 0.55), k = Math.min(1, dt * 5);
    for (const b of out) {
      for (const o of [core, ...out]) if (o !== b) {
        const a: V3 = o === core ? [0, 0, 0] : o.off!, dx = b.off![0] - a[0] || 0.01, dy = b.off![1] - a[1] || 0.01, d = Math.hypot(dx, dy), gap = (o === core ? core.scale * 0.86 : o.scale) + b.scale * 1.04 - d;
        if (gap > 0) { b.off![0] += (dx / d) * gap * k; b.off![1] += (dy / d) * gap * k; }
      }
      const s = b.scale * 1.04, X = clamp(core.home[0] + b.off![0], Math.min(x0 + s, 0), Math.max(x1 - s, 0)), lo = y0 + s + 46 / this.unit, hi = y1 - b.scale * 1.2, Y = clamp(core.home[1] + b.off![1], Math.min(lo, hi), hi);
      b.off![0] += (X - core.home[0] - b.off![0]) * k * 2; b.off![1] += (Y - core.home[1] - b.off![1]) * k * 2;
    }
  }

  // ================================================================ moves

  private paint(b: Body, name: FlavourName, duration = 0) {
    const { clear, lit: sca } = FLAVOURS[name];
    b.flavour = name;
    if (!duration) { b.clear = [...clear] as V3; b.sca = [...sca] as V3; return; }
    gsap.to(b.clear, { 0: clear[0], 1: clear[1], 2: clear[2], duration, ease: 'sine.inOut', overwrite: true });
    gsap.to(b.sca, { 0: sca[0], 1: sca[1], 2: sca[2], duration, ease: 'sine.inOut', overwrite: true });
  }

  private ripple(at: V3, amp: number) { this.ripples.push({ at: [...at], t: 0, amp }); if (this.ripples.length > 4) this.ripples.shift(); }
  private snap(n: Bridge) { gsap.killTweensOf(n); const i = this.bridges.indexOf(n); if (i >= 0) this.bridges.splice(i, 1); }

  private spawn(id: string, pos: V3, part: number) {
    const core = this.core, b = new Body(id, core.to);
    b.fromSlot = b.toSlot = this.slotOf(core.to); b.work = core.work; b.flavour = core.flavour; b.pos = pos; b.home = [...pos]; b.size = core.size; b.part = part;
    b.clear = [...core.clear]; b.sca = [...core.sca]; b.look = [...core.look];
    this.bodies.push(b); this.settleSpots(); b.settle();
    return b;
  }

  /** A sticky strand that thins out and snaps. */
  private strand(a: Body, b: Body, ra: number, rb: number, duration: number) {
    if (this.bridges.length >= BRIDGES - this.drops.length) return;
    const n: Bridge = { a, b, inner: a.at, tip: b.at, ra, rb, k: 0.24 };
    this.bridges.push(n);
    gsap.to(n, { ra: 0.012, rb: 0.012, k: 0.05, duration, ease: 'power2.in', onComplete: () => { this.snap(n); sound.snap(); } });
  }

  /** How big a piece pulled off by hand is, next to him. */
  private bit(n: number) { return n <= 2 ? 0.54 : n === 3 ? 0.5 : n === 4 ? 0.46 : 0.42; }
  /** What he gives away in pieces he is missing himself. */
  private share(duration = 0.7) {
    const loose = this.bodies.filter((b) => b.off && !this.leaving.has(b)), size = this.bit(loose.length);
    gsap.to(this.core, { part: Math.cbrt(Math.max(1 - 0.8 * loose.length * size ** 3, 0.3)), duration, ease: 'back.out(1.8)', overwrite: 'auto' });
    for (const b of loose) gsap.to(b, { part: size, duration, ease: 'back.out(1.8)', overwrite: 'auto' });
  }

  /** Change one body's shape, and its flavour with it. */
  async become(id: string, mold: Mold, flavour?: FlavourName) {
    // some shapes take longer to make than others: whatever was asked for last is what he becomes
    const b = this.find(id); if (!b) return;
    const turn = (this.asked.get(b) ?? 0) + 1; this.asked.set(b, turn);
    const c = await castMold(mold);
    if (!this.bodies.includes(b) || this.asked.get(b) !== turn) return;
    if (flavour) this.paint(b, flavour, this.calm ? 0 : 0.3 * this.tempo);
    b.work = c.mold.work ?? 'hop';
    if (b.to === c) return;
    this.tweens.get(b)?.kill();
    if (b.morph > 0.5) { b.from = b.to; b.fromSlot = b.toSlot; }
    b.to = c; b.toSlot = this.slotOf(c); b.morph = 0;
    if (this.calm) { b.morph = 1; b.round = 0; b.twirl = 0; return; }
    const t = gsap.timeline({ onComplete: () => { b.from = c; b.fromSlot = b.toSlot; b.morph = 1; b.twirl = 0; } });
    this.tweens.set(b, t);
    // he gathers himself into a ball, turns once on the spot, and opens out as something else
    t.to(b, { round: 0.92, duration: 0.22, ease: 'power2.in' })
      .call(() => { b.squash(b.scale > 0.7 ? 2.4 : 1.8); sound.morph(b.scale); }, [], 0.1)
      .fromTo(b, { twirl: 0 }, { twirl: Math.PI * 2, duration: 0.8, ease: 'power2.inOut' }, 0)
      .to(b, { morph: 1, duration: 0.2, ease: 'none' }, 0.18)
      .to(b, { round: 0, duration: 0.95, ease: 'elastic.out(1.05,0.42)' }, 0.32)
      .call(() => { b.squash(-2.2); b.shiver(1); }, [], 0.34)
      .timeScale(1 / this.tempo);
    await t.then();
  }

  /** He takes a piece back in: it lands, he swallows, and he lights up. */
  private gulp(b: Body) {
    const core = this.core, way = unit(sub(b.at, core.at)), v = b.vel, s = Math.min(1, b.scale / Math.max(core.scale, 0.1));
    core.knock([way[0] * 0.8, way[1] * 0.8, way[2] * 0.8], [clamp(v[0] * 0.4, -2.4, 2.4), clamp(v[1] * 0.4, -2.4, 2.4), -0.6], 0.4 + 0.6 * s);
    core.vel[0] += clamp(v[0] * 0.1, -0.8, 0.8); core.vel[1] += clamp(v[1] * 0.1, -0.8, 0.8);
    this.ripple(add(core.at, way, core.scale), 0.035 * core.scale); sound.gulp(b.scale); core.feel('joy', 0.9);
    this.shock = Math.max(this.shock, 0.5);
    gsap.fromTo(core, { glow: 0.28 }, { glow: 0, duration: 0.55, ease: 'power2.in', overwrite: 'auto' });
  }

  /**
   * The opening. He bursts into a ring of different somebodies, who circle him, change once more on the way round,
   * and pour back in, faster and faster, like water down a drain.
   */
  async whirl(looks: [Look, Look][], { out = 0.6, round = 0.86, back = 0.62 } = {}) {
    const core = this.core, n = looks.length, act = this.act, hw = this.w / 2 / this.unit, hh = this.h / 2 / this.unit, f = (v: number) => v / core.size;
    await Promise.all(looks.flat().map((l) => castMold(l.mold)));
    if (act !== this.act) return;
    const size = Math.min(0.5, hw * 0.27), rx = Math.min(hw - size * 1.25, 2.85), ry = Math.min(hh * 0.88 - size * 1.28, 1.6), left = Math.min(0.6, hw * 0.36), end = out + round + back + n * 0.04;
    // how far round they have got after so many seconds: gently away, steady, then ever faster as they fall in
    const steps = Math.ceil(end * 120) + 2, gone = new Float32Array(steps);
    for (let i = 1; i < steps; i++) { const t = i / 120, u = clamp((t - out - round) / back); gone[i] = gone[i - 1] + (1 + 1.5 * clamp(t / out) ** 2 + 6.2 * u ** 1.7) / 120; }
    const angle = (t: number) => { const x = clamp(t * 120, 0, steps - 1.001), i = Math.floor(x); return gone[i] + (gone[i + 1] - gone[i]) * (x - i); };

    this.shock = 0.6; sound.pop(0.8);
    gsap.to(core, { part: f(left), duration: 0.5, ease: 'back.out(2.4)', overwrite: 'auto' });
    core.squash(-2.6); core.shiver(2);
    for (const d of this.drops) { d.pos = [...core.pos]; d.vel = [(Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, 1]; gsap.to(d, { size: 1, duration: 0.5, ease: 'back.out(2)' }); }
    let home = 0;
    const made = looks.map(([l]) => this.spawn(l.id, [...core.at], f(size * 0.3)));
    this.gaze = made[0];
    await Promise.all(made.map(async (b, i) => {
      const [first, then] = looks[i], a0 = Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2, late = i * 0.022, home0 = out + round + i * 0.04;
      this.strand(core, b, left * 0.42, size * 0.4, 0.34);
      gsap.to(b, { part: f(size), duration: 0.5, delay: late, ease: 'back.out(1.6)' });
      gsap.delayedCall(0.06 + late, () => void this.become(first.id, first.mold, first.flavour));
      gsap.delayedCall(out + round * 0.3 + i * 0.05, () => void this.become(first.id, then.mold, then.flavour));
      gsap.to(b, { goo: 0.3 * Math.min(1, left * 1.6), duration: 0.3, delay: home0 + back * 0.4 });
      gsap.to(b, { part: f(size * 0.42), duration: back * 0.5, delay: home0 + back * 0.5, ease: 'power1.in' });
      gsap.delayedCall(home0 + back * 0.45, () => this.paint(b, core.flavour, back * 0.4)); // they turn back into him on the way in
      await b.fly(home0 + back, (t) => {
        const r = easeOut(clamp((t - late) / out)) * (1 - easeIn(clamp((t - home0) / back))), a = a0 - angle(t), s = Math.sin(a);
        return [core.pos[0] + Math.cos(a) * rx * r, core.pos[1] + (s * ry + 0.1) * r, core.pos[2] - s * 0.8 * r + 0.12];
      });
      if (!this.bodies.includes(b)) return;
      home++; this.gulp(b); this.remove(b, false);
      gsap.to(core, { part: f(left) + (1 - f(left)) * (home / n), duration: 0.4, ease: 'back.out(3)', overwrite: 'auto' });
    }));
    this.gaze = 'pointer';
  }

  /** Throw a drop of himself at a place on the screen. Resolves when it gets there. */
  async toss(x: number, y: number, wide: number, seconds: number) {
    const b = this.spawn('drop', [...this.core.at], 0.05), core = this.core, to = this.world(x, y, 0.4), from: V3 = [...core.at];
    b.open = 0; b.size = 1; b.morph = 1; b.from = b.to = ROUND; b.fromSlot = b.toSlot = -1;
    this.strand(core, b, core.scale * 0.3, 0.12, seconds * 0.6);
    gsap.to(b, { part: wide / 2 / this.unit, duration: seconds * 0.8, ease: 'power2.out' });
    const e = gsap.parseEase('power2.inOut');
    await b.fly(seconds, (t) => { const u = e(t / seconds), s = Math.sin(Math.PI * u); return [from[0] + (to[0] - from[0]) * u + 0.55 * s, from[1] + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u + 0.5 * s]; });
    this.remove(b, false);
  }

  /** Settle where he belongs, with some weight: a small hop, a fall, and he bobs at the bottom of it like a float on water. */
  land() {
    const b = this.core, from: V3 = [...b.pos]; if (this.calm) return;
    const w = 9, loss = 0.22 * w, beat = w * 0.9755, up = 3.1;
    b.squash(-1.6); sound.boing(0.6, b.scale); gsap.delayedCall(0.44, () => b.squash(1.7));
    void b.fly(0.95, (t) => {
      const e = easeInOut(clamp(t / 0.6)), high = from[1] - b.home[1];
      return [from[0] + (b.home[0] - from[0]) * e, b.home[1] + Math.exp(-loss * t) * (high * Math.cos(beat * t) + ((up + loss * high) / beat) * Math.sin(beat * t)), from[2] + (b.home[2] - from[2]) * e];
    });
  }

  /** He comes apart. Each flies out in an arc to its own place and becomes what it has to be. `keep` is how big he still is himself. Out of the `brain` or the `sky` they do not come off him: their dots stream out of the student's head, or they come in with the scrolling: dropping from above, or rising from below. */
  async split(looks: Look[], keep: number, out?: 'brain' | 'sky') {
    const core = this.core, act = this.act, easy = this.easy;
    looks = looks.filter((l) => !this.find(l.id)).slice(0, MAX_HELPERS - this.helpers); this.kept = keep; this.sent = looks.length;
    await Promise.all(looks.map((l) => castMold(l.mold)));
    if (act !== this.act) return;
    if (out) {
      gsap.to(core, { part: keep, duration: this.calm ? 0 : 0.6, ease: 'power2.inOut', overwrite: 'auto' });
      const casts = await Promise.all(looks.map((l) => castMold(l.mold))); if (act !== this.act) return;
      await Promise.all(looks.map((l, i) => {
        const b = this.spawn(l.id, [...core.at], 1); b.thought = true; b.born = +(out === 'sky'); b.pos = [...b.home]; this.wear(b, casts[i]); this.paint(b, l.flavour);
        if (out === 'sky' && !this.calm) return this.enter(b, i * 0.09);
      }));
      return;
    }
    if (this.calm) { for (const l of looks) { const b = this.spawn(l.id, [...core.at], 1); b.pos = [...b.home]; void this.become(l.id, l.mold, l.flavour); } gsap.set(core, { part: keep }); return; }
    sound.rumble(0.3); core.squash(2.4); gsap.to(core, { part: 1.06, duration: 0.24 * easy, ease: 'power1.in', overwrite: 'auto' });
    for (let i = 0; i < 3; i++) { core.shiver(1.6 + i * 0.6); await wait(80 * easy); }
    if (act !== this.act) return;
    gsap.to(core, { part: keep, duration: 0.7 * easy, ease: 'back.out(2)', overwrite: 'auto' });
    await Promise.all(looks.map(async (l, i) => {
      await wait(i * 85 * easy); if (act !== this.act) return;
      const b = this.spawn(l.id, [...core.at], 0.3), end = 0.95 * easy;
      this.strand(core, b, core.scale * 0.3, b.size * 0.5, 0.42 * easy); sound.pop(b.size);
      const o = sub(b.home, core.pos), l0 = len(o) || 1; core.knock([o[0] / l0, o[1] / l0, 0.3], [(-o[0] / l0) * 0.9, (-o[1] / l0) * 0.9, -0.6]);
      gsap.to(b, { part: 1, duration: 0.6 * easy, ease: 'back.out(1.5)' });
      gsap.delayedCall(0.2 * easy, () => void this.become(l.id, l.mold, l.flavour));
      await b.fly(end, (t) => { const u = t / end, e = easeOut(u), p = swing(sub(b.home, core.pos), 1.15 * (1 - u) ** 2, e); p[2] = (b.home[2] - core.pos[2]) * e + 0.5 * Math.sin(Math.PI * u); return add(core.pos, p); });
    }));
  }

  /**
   * The row moves on by one. Everybody takes over the next place along, so whoever stood beside him is him from now on,
   * and whoever fell off one end joins the other end as somebody new. Called half way between two places, nothing is seen to jump.
   */
  shift(way: 1 | -1, sides: number, fresh: Omit<Look, 'id'>) {
    const row = Array.from({ length: 2 * sides + 1 }, (_, i) => this.find(inRow(i - sides)));
    if (!row[sides + way]) return false; // nobody there to take over
    const last = row[way > 0 ? 0 : 2 * sides];
    row.forEach((b, i) => { if (b) b.id = inRow(b === last ? way * sides : i - sides - way); });
    const c = this.find(CORE)!; this.bodies.splice(this.bodies.indexOf(c), 1); this.bodies.unshift(c);
    if (!last || last === c || this.leaving.has(last)) return true;
    const turn = (this.asked.get(last) ?? 0) + 1; this.asked.set(last, turn); last.fresh = true;
    void castMold(fresh.mold).then((k) => {
      if (this.asked.get(last) !== turn) return;
      this.wear(last, k);
    });
    this.paint(last, fresh.flavour);
    return true;
  }

  /** Everybody has been given a new place: down there they drop, one after the other, and up there they rise. */
  resettle(ids: string[], down: boolean) {
    ids.forEach((id, n) => {
      const b = this.find(id), s = this.spots.get(id); if (!b || !s || b.gone) return;
      const size = (s.wide / 2) * ((DIST - (s.z ?? 0)) / DIST / this.unit), late = n * 0.08; if (this.calm) { b.path = null; b.fresh = true; return; }
      gsap.fromTo(b, { part: b.scale / Math.max(size, 0.001) }, { part: 1, duration: 0.6, delay: late, ease: 'power2.inOut', overwrite: 'auto' });
      void (down ? this.fall(b, late) : this.rise(b, late));
    });
  }

  /** From one company straight on to the next: everybody who is out flies to a new place and becomes what is wanted there. Who is missing comes in with the scrolling, who is left over goes. */
  async flow(looks: Look[]) {
    const act = this.act, casts = await Promise.all(looks.map((l) => castMold(l.mold))); if (act !== this.act) return;
    const free = this.bodies.slice(1).filter((b) => !this.leaving.has(b)), went: string[] = [], take = (b?: Body) => { if (b) free.splice(free.indexOf(b), 1); return b; };
    const cast = casts.map((c) => take(free.find((b) => b.to === c))).map((b) => b ?? take(free[0])); // whoever is that already stays it
    for (const b of cast) if (b) b.id = '';
    looks.forEach((l, i) => {
      const b = cast[i]; if (b) { b.id = l.id; went.push(l.id); void this.become(l.id, l.mold, l.flavour); return; }
      const extra = this.spawn(l.id, [...this.core.at], 1); extra.thought = true; extra.pos = [...extra.home]; this.wear(extra, casts[i]); this.paint(extra, l.flavour); if (!this.calm) void this.enter(extra, i * 0.09);
    });
    for (const b of free) void this.absorb(b);
    this.resettle(went, !this.upward);
  }

  /** Come in from the edge of the screen the page is moving away from. */
  private enter(b: Body, late: number) {
    const edge = this.world(0, this.upward ? this.h : 0, 0)[1], far = b.size * 1.3; b.pos[1] = this.upward ? Math.min(b.home[1] - far, edge - far) : edge + far;
    return this.upward ? this.rise(b, late) : this.fall(b, late);
  }

  /** Fan out and shoot up, a little too far, and sink into place. At the top some dust flies off. */
  private rise(b: Body, late: number) {
    const from: V3 = [...b.pos], T = 1, side = b.home[0] >= 0 ? 1 : -1, over = gsap.parseEase('back.out(1.5)');
    const way = b.fly(late + T, (t) => {
      const u = clamp((t - late) / T), e = over(u ** 1.6), x = easeOut(clamp(u * 1.7)), h = b.home; // first apart, then up: nobody passes through anybody else
      return [from[0] + (h[0] - from[0]) * x + side * 0.35 * Math.sin(Math.PI * u), from[1] + (h[1] - from[1]) * e, from[2] + (h[2] - from[2]) * x + 0.3 * Math.sin(Math.PI * x)];
    }), mine = b.path;
    gsap.delayedCall(late + T * 0.62, () => { if (b.path !== mine) return; b.squash(-1.6); sound.pop(b.scale * 0.5); gsap.fromTo(b, { spray: 1 }, { spray: 0, duration: 0.9, ease: 'none' }); });
    return way;
  }

  /** Fall from where he is, or from just above the page, to his place: ever faster, then two small bounces and a little dust. */
  private fall(b: Body, late: number) {
    const from: V3 = [b.pos[0], Math.min(b.pos[1], this.world(0, 0, 0)[1] + b.size * 1.2), b.pos[2]], T = 0.62, bounces = [[0.36, 0.5], [0.24, 0.16]];
    const way = b.fly(late + T + 0.6, (t) => {
      const h = b.home, u = Math.max(t - late, 0), f = Math.min(1, u / T), e = easeInOut(f), x = from[0] + (h[0] - from[0]) * e, z = from[2] + (h[2] - from[2]) * e;
      if (f < 1) return [x, h[1] + (from[1] - h[1]) * (1 - f * f), z];
      let v = u - T; for (const [long, high] of bounces) { if (v < long) { const p = v / long; return [x, h[1] + 4 * p * (1 - p) * high * b.scale, z]; } v -= long; }
      return [...h];
    }), mine = b.path;
    gsap.delayedCall(late + T, () => { if (b.path !== mine) return; b.squash(2.4); sound.boing(0.35, b.scale); gsap.fromTo(b, { spray: 1 }, { spray: 0, duration: 0.8, ease: 'none' }); });
    return way;
  }

  /** Be this at once, without a change to be seen. */
  private wear(b: Body, c: Cast) { this.tweens.get(b)?.kill(); b.from = b.to = c; b.fromSlot = b.toSlot = this.slotOf(c); b.morph = 1; b.round = b.twirl = 0; b.work = c.mold.work ?? 'hop'; }

  /** A piece comes home in a curve and melts into him. */
  absorb(who: string | Body) {
    const b = typeof who === 'string' ? this.find(who) : who; if (!b || b === this.core) return Promise.resolve();
    const under = this.leaving.get(b); if (under) return under; // on the way already: whoever asks again waits for the same
    const way = this.comeHome(b); if (this.bodies.includes(b)) this.leaving.set(b, way);
    return way;
  }
  private async comeHome(b: Body) {
    const core = this.core; b.busy = 0; b.held = null; b.pull = null;
    if (b.thought) { // he did not come off him, so he does not go back into him either: he falls to dust
      b.lift = this.upward ? -1 : 1; if (!this.calm) await gsap.to(b, { gone: 1, duration: 0.45, ease: 'none' }).then();
      return this.bodies.includes(b) ? this.remove(b) : undefined;
    }
    if (!this.calm) {
      const o = sub(b.pos, core.pos), end = (0.5 + Math.min(0.35, len(o) * 0.09)) * this.easy, part = b.part;
      gsap.to(b, { goo: 0.34 * Math.min(1, core.scale), duration: end * 0.5, delay: end * 0.4 });
      gsap.to(b, { part: part * 0.5, duration: end * 0.4, delay: end * 0.6, ease: 'power1.in', overwrite: 'auto' });
      await b.fly(end, (t) => { const u = t / end, p = swing(o, -1.5 * u * u, 1 - easeIn(u)); p[1] *= 1 - 0.55 * Math.sin(Math.PI * u); return add(core.pos, p); });
      if (!this.bodies.includes(b)) return;
      this.gulp(b);
    }
    this.remove(b);
  }
  private remove(b: Body, settle = true) {
    gsap.killTweensOf(b); this.tweens.get(b)?.kill(); this.tweens.delete(b); this.leaving.delete(b); this.asked.delete(b);
    for (const n of this.bridges.filter((q) => q.a === b || q.b === b)) this.snap(n);
    if (this.grab?.body === b) this.grab = null;
    if (this.gaze === b) this.gaze = 'pointer';
    const i = this.bodies.indexOf(b); if (i > 0) this.bodies.splice(i, 1);
    if (!settle) return;
    const left = this.bodies.slice(1).filter((o) => !this.leaving.has(o));
    if (left.some((o) => o.off) || !left.length) this.share(0.5); else gsap.to(this.core, { part: this.kept + (1 - this.kept) * (1 - left.length / this.sent), duration: 0.4, ease: 'back.out(2.4)', overwrite: 'auto' });
  }

  /** Everyone comes home. */
  async gather() {
    await Promise.all(this.bodies.slice(1).map(async (b, i) => { await wait(this.calm || b.thought ? 0 : i * 75 * this.easy); await this.absorb(b); }));
    if (!this.helpers) gsap.to(this.core, { part: 1, duration: this.calm ? 0 : 0.5, ease: 'back.out(2)', overwrite: 'auto' });
  }
  /** Stop coming apart: nobody else sets off, and those on their way hang where they are. */
  halt() { this.act++; for (const b of this.bodies.slice(1)) if (b.path) { const way = b.path; b.path = null; way.done?.(); } }

  /** Put him, small and eyeless, in the middle of a blank page. */
  blankPage() {
    const c = this.core; c.open = 0; c.part = 0.001; c.vel = [0, 0, 0]; this.settleSpots(); c.pos = [...c.home];
    for (const d of this.drops) { d.size = 0; d.pos = [...c.pos]; }
  }
  /** Drop everything and stand ready, for when there is no opening or it is cut short. */
  rest() {
    const c = this.core; this.act++; this.asked = new WeakMap(); gsap.killTweensOf([c, ...this.drops]); this.tweens.get(c)?.kill();
    for (const b of this.bodies.slice(1)) this.remove(b, false);
    c.from = c.to = ROUND; c.fromSlot = c.toSlot = -1; c.morph = 1; c.round = c.twirl = 0; c.path = null; this.paint(c, 'strawberry'); c.open = 1; c.part = 1; this.gaze = 'pointer';
    this.settleSpots(); c.pos = [...c.home]; c.vel = [0, 0, 0];
    for (const d of this.drops) { d.size = 1; d.pos = [...c.pos]; }
  }

  work(id: string, on: boolean) { const b = this.find(id); if (b) gsap.to(b, { busy: on ? 1 : 0, fizz: on ? 0.8 : 0, glow: on ? 0.16 : 0, duration: 0.5 }); }
  cheer(id = CORE) {
    const b = this.find(id); if (!b) return;
    gsap.to(b, { happy: 1, duration: 0.15 }); gsap.to(b, { happy: 0, duration: 0.25, delay: 1.9 }); sound.done();
    if (!this.calm) { this.hopUp(id); gsap.fromTo(b, { twirl: 0 }, { twirl: Math.PI * 2, duration: 0.9 * this.easy, ease: 'power2.inOut', onComplete: () => { b.twirl = 0; } }); }
  }
  /** A keystroke in the prompt. */
  tick() { const b = this.core; b.feel('curious', 1.4); b.knock([(Math.random() - 0.5) * 0.6, -0.5, 0.7], [(Math.random() - 0.5) * 0.35, 0.4, 0.1], 0.7); sound.type(); }
  /** Make him look somewhere, or let him look about by himself again. */
  lookAt(to: [number, number] | null) { this.gaze = to ?? 'pointer'; }
  attend(prompt: boolean) { this.gaze = prompt ? 'prompt' : 'pointer'; }
  hopUp(id = CORE) { const b = this.find(id); if (b && !b.path && !b.held) { b.vel[1] += 3.2 * Math.max(b.scale, 0.5); b.squash(-2); if (b.mood !== 'wink') b.feel('whee', 0.8); sound.boing(0.7, b.scale); } }
  /** The page was flung past him: he is dragged along a little. */
  drag(v: number) { this.rolled = this.time; for (const b of this.bodies) if (!b.path && !b.held) b.vel[1] += v; }

  // ================================================================ every frame

  private frame = (_t: number, ms: number) => {
    if (this.lost) return;
    const dt = Math.min(ms / 1000, 0.05);
    this.time += dt;
    if (this.coming) try { this.coming(); } catch (e) { console.error(e); this.coming = null; this.lost = true; void this.giveUp('the card could not build him'); return; }
    else this.pace(ms);
    this.on.frame?.(); this.settleSpots();
    const k = Math.min(1, dt * 3.2); this.ptr.lx += (this.ptr.x - this.ptr.lx) * k; this.ptr.ly += (this.ptr.y - this.ptr.ly) * k;
    this.shock *= Math.exp(-dt * 4.2);
    this.lookAbout(dt); this.jostle(dt);

    this.acc = Math.min(this.acc + dt, 0.06);
    const h = 1 / 240;
    while (this.acc >= h) {
      this.pulling(h);
      for (const b of [...this.bodies]) b.step(h, 0.35, this.calm);
      this.float(h);
      this.acc -= h;
      for (const b of this.bodies) b.settle();
    }
    for (const b of this.bodies) { b.wave = this.calm ? 0 : this.time * 1.5; b.bubbles(dt); }
    for (const r of this.ripples) r.t += dt; this.ripples = this.ripples.filter((r) => r.t < 1.3);
    let shiver = 0; for (const b of this.bodies) for (let i = 0; i < 9; i++) shiver = Math.max(shiver, Math.abs(b.av[i]));
    sound.wobble(Math.min(1, shiver / 7));

    // Redraw only as often as is worth it: every frame while the page moves, smoothly while he floats, gently while the window is in the background.
    this.undrawn += ms; if (this.undrawn + 1 < (this.time - this.rolled < 0.2 ? 0 : !document.hasFocus() ? 33 : shiver > 0.12 || this.grab || this.wall.moving || this.time - this.ptr.seen < 1 ? 8 : 15)) return;
    this.undrawn = 0;
    this.aimCamera(); this.draw();
    for (const [id, el] of this.tags) {
      const b = this.find(id); if (!b) continue;
      const [x, y] = this.project([b.at[0], b.at[1] + b.base * b.scale - 0.05, b.at[2]]);
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    }
  };

  /** Loose drops drift round him and trail behind when he moves. */
  private float(dt: number) {
    const c = this.core, s = c.scale, still = this.calm ? 0 : this.time, low = this.world(0, this.yard.bottom, 0.3)[1] + 0.22;
    for (const d of this.drops) {
      const a = d.turn + still * d.pace, r = d.far * s, x = Math.cos(a) * r, y = Math.sin(a) * r * 0.82;
      const to: V3 = [c.pos[0] + x, Math.max(c.pos[1] + y * Math.cos(d.tilt), low), c.pos[2] + y * Math.sin(d.tilt) + 0.1];
      for (let i = 0; i < 3; i++) { d.vel[i] += ((to[i] - d.pos[i]) * 22 - d.vel[i] * 6.2) * dt; d.pos[i] += d.vel[i] * dt; }
    }
  }

  /** Draw fewer pixels when the machine cannot keep up, and try more again once it can. */
  private pace(ms: number) {
    if (document.visibilityState === 'hidden') { this.frames = this.spent = 0; return; }
    // looked at twice a second, so a slow PC is not slow for long
    this.frames++; this.spent += Math.min(ms, 400); if (this.frames < 4 || this.spent < 500) return;
    const each = this.spent / this.frames, least = this.flat ? 0.6 : 0.38; this.frames = this.spent = 0;
    if (this.cap && each < this.cap * 1.15) return;
    if (each > 21 && this.quality > least) {
      // when fewer pixels make no difference, it is the browser that holds back, to save the battery: then he may as well look his best
      this.vain = this.before && each > this.before * 0.9 && each < 36 ? this.vain + 1 : 0; this.before = each;
      if (this.vain === 2) { this.cap = each; this.vain = this.before = 0; this.quality = this.ceiling; this.resize(); return; }
      if (this.raised) this.ceiling = this.quality * 0.9;
      this.quality = Math.max(least, this.quality * clamp(Math.sqrt(16 / each), 0.55, 0.9)); this.raised = false; this.late = 0; this.resize();
    } else if (each > 40 && !this.flat) { if (++this.late >= 3) void this.giveUp(`${Math.round(1000 / each)} frames a second`); }
    else { this.late = 0; if (each < 17.6 && this.quality < this.ceiling) { this.quality = Math.min(this.ceiling, this.quality * 1.12); this.raised = true; this.resize(); } }
  }

  private lookAbout(dt: number) {
    const idle = this.time - this.ptr.seen > 3.5, core = this.core;
    this.glance.t -= dt; if (this.glance.t < 0) { this.glance = { t: 1.2 + Math.random() * 2.6, x: (Math.random() - 0.5) * 1.3, y: (Math.random() - 0.4) * 0.7 }; }
    for (const b of this.bodies) {
      const [x, y] = this.project(b.at), g = this.gaze;
      if (b === core && g instanceof Body) { const o = unit(sub(g.at, b.at)); b.lookTo = [o[0], o[1]]; }
      else if (b === core && Array.isArray(g)) b.lookTo = g;
      else if (b === core && g === 'prompt') b.lookTo = [0.1 * Math.sin(this.time), -0.95];
      else if (b.busy > 0.5) b.lookTo = [Math.sin(this.time * 2.1 + x) * 0.55, -0.45];
      else if (idle) b.lookTo = b === core ? [this.glance.x, this.glance.y] : [this.glance.x * 0.6, this.glance.y];
      else { const dx = this.ptr.x * this.w - x, dy = y - this.ptr.y * this.h, n = this.h * 0.3; b.lookTo = [dx / Math.hypot(dx, n), dy / Math.hypot(dy, n)]; }
    }
  }

  private pack() {
    const B = this.block, eye = this.eye; let o = 0;
    for (const b of this.bodies) {
      const { mi, rot: R, q, at } = b, s = b.scale, put = (x: number, y: number, z: number, w: number) => { B[o++] = x; B[o++] = y; B[o++] = z; B[o++] = w; };
      for (let k = 0; k < 3; k++) { const x = mi[k * 3] / s, y = mi[k * 3 + 1] / s, z = mi[k * 3 + 2] / s; put(x, y, z, -(x * at[0] + y * at[1] + z * at[2])); }
      put(R[0], R[3], R[6], b.fromSlot); put(R[1], R[4], R[7], b.toSlot); put(R[2], R[5], R[8], b.morph);
      const undo = (v: V3): V3 => [mi[0] * v[0] + mi[1] * v[1] + mi[2] * v[2], mi[3] * v[0] + mi[4] * v[1] + mi[5] * v[2], mi[6] * v[0] + mi[7] * v[1] + mi[8] * v[2]];
      const far = clamp(b.morph) * (1 - 0.6 * b.round), w = [b.tight, b.round, 0, b.happy, b.blink, b.glow], dense = (b.from.dense + (b.to.dense - b.from.dense) * far) / Math.pow(Math.max(s, 0.1), 0.85);
      for (let t = 0; t < 6; t++) { const v = undo([q[t], q[6 + t], q[12 + t]]); put(v[0], v[1], v[2], w[t]); }
      put(at[0], at[1], at[2], b.reach + b.goo * 1.2);
      put(soak(b.clear[0]) * dense, soak(b.clear[1]) * dense, soak(b.clear[2]) * dense, b.goo); put(b.sca[0], b.sca[1], b.sca[2], 0);
      // the face rides on the bend of the jelly around it
      const ride = (r: V3): V3 => { const d: V3 = [0, 0, 0]; for (let i = 0; i < 3; i++) { const k = i * 6; d[i] = q[k] * r[0] * r[0] + q[k + 1] * r[1] * r[1] + q[k + 2] * r[2] * r[2] + q[k + 3] * r[0] * r[1] + q[k + 4] * r[1] * r[2] + q[k + 5] * r[2] * r[0]; } const u = undo(d); return [r[0] + u[0], r[1] + u[1], r[2] + u[2]]; };
      const e = b.eyes(); for (const i of [0, 1] as const) { const p = ride(e.at[i]); put(p[0], p[1], p[2], e.r); }
      // where his colour falls on the wall behind, a little down and to the right, away from the lamp
      const k = (-WALL - eye[2]) / (at[2] - eye[2]);
      put(eye[0] + (at[0] - eye[0]) * k + 0.22 * s, eye[1] + (at[1] - eye[1]) * k - 0.42 * s, Math.max(s * k * 1.3, 0.01), 0.5 * Math.min(1, s * 1.6));
      const n = this.bodies.indexOf(b), k0 = (STRIDE * MAX + n * BUBBLES) * 4;
      for (let i = 0; i < BUBBLES; i++) { const p = ride(b.fromCast([b.bub[i * 4], b.bub[i * 4 + 1], b.bub[i * 4 + 2]])); B.set([p[0], p[1], p[2], b.bubbleSize(i)], k0 + i * 4); }
    }
  }

  /** The same scene, from pictures. */
  private sketch(flat: Flat) {
    const s = this.core.scale;
    flat.draw({
      bodies: this.bodies, wall: this.wall, far: (this.unit * DIST) / (DIST + WALL),
      see: (p) => [...this.project(p), (this.unit * DIST) / (DIST - p[2])],
      strands: this.bridges.map((t) => ({ from: t.b ? t.a.at : t.inner, to: t.b ? t.b.at : t.tip, ra: t.ra, rb: t.rb, flavour: t.a.flavour })),
      drops: this.drops.map((d, i) => ({ pos: d.pos, r: d.size * s * DROPS[i] })).filter((d) => d.r > 0.004),
    });
  }

  private draw() {
    if (this.flat) return this.sketch(this.flat);
    const gl = this.gl, W = this.canvas.width, Hh = this.canvas.height, s = this.core.scale;
    if (!this.main) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(...(this.milk.map((v) => v ** (1 / 2.2)) as V3), 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    const { p, u } = this.main;
    this.pack();
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, this.block);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, this.vol);

    // strands and drops are the same thing to the picture. A thin one is given more colour, or it would look like water.
    const br = new Float32Array(BRIDGES * 12), size = (b: Body) => b.scale; let n = 0;
    for (const t of this.bridges.slice(0, BRIDGES)) br.set([...(t.b ? t.a.at : t.inner), t.ra, ...(t.b ? t.b.at : t.tip), t.rb, t.k, this.bodies.indexOf(t.a), this.bodies.indexOf(t.b ?? t.a), clamp((0.36 * size(t.a)) / Math.max(t.ra, 0.04), 1, 5)], n++ * 12);
    for (const [i, d] of this.drops.entries()) { const r = d.size * s * DROPS[i]; if (r > 0.004 && n < BRIDGES) br.set([...d.pos, r, ...d.pos, r, 0.07 * s, 0, 0, clamp((0.42 * s) / r, 1, 11)], n++ * 12); }
    const t = this.press, dent = add(t.at, t.n, t.r - t.depth), rp = new Float32Array(16), ra = new Float32Array(4); this.ripples.forEach((r, i) => { rp.set([...r.at, r.t], i * 4); ra[i] = r.amp; });

    gl.useProgram(p);
    gl.uniform1i(u.uN, this.bodies.length); gl.uniform1i(u.uVol, 0); gl.uniform3fv(u.uL, LAMP); gl.uniform1f(u.uWave, this.core.wave);
    gl.uniform1i(u.uBN, n); gl.uniform4fv(u.uBr, br);
    gl.uniform4f(u.uTouch, dent[0], dent[1], dent[2], t.depth > 0.004 ? t.r : 0);
    gl.uniform1i(u.uRN, this.ripples.length); gl.uniform4fv(u.uRip, rp); gl.uniform1fv(u.uRipA, ra);
    this.wall.show(u, (this.unit * DIST) / (DIST + WALL), this.w, this.h);
    gl.uniform1f(u.uShock, this.calm ? 0 : this.shock); gl.uniform1f(u.uTime, this.calm ? 0 : this.time % 600);
    gl.uniform3fv(u.uEye, this.eye); gl.uniform3fv(u.uRt, this.rt); gl.uniform3fv(u.uUp, this.up); gl.uniform3fv(u.uFw, this.fw);
    gl.uniform4f(u.uLens, (TAN * this.w) / this.h, TAN, 0, 0); gl.uniform1f(u.uPix, (2 * TAN) / Hh);
    gl.uniform3fv(u.uMilk, this.milk);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, W, Hh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(this.post.p);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.target); gl.uniform1i(this.post.u.uT, 5); gl.uniform2f(this.post.u.uS, W, Hh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

const wait = (ms: number) => new Promise<void>((done) => { if (ms > 0) gsap.delayedCall(ms / 1000, done); else done(); });

interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
/** Set a program building. Nothing waits for it yet. */
function begin(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
  gl.linkProgram(p); return p;
}
/** Wait for it, and find its controls. */
function finish(gl: WebGL2RenderingContext, p: WebGLProgram): Program {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error([...(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(p)].filter(Boolean).join('\n') || 'shader');
  const u: Program['u'] = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u };
}
