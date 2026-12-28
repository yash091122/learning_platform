// One piece of jelly, afloat. Its wobble is 27 ringing springs: nine for stretch and shear,
// eighteen for bend and bulge. Everything is smooth, so the shader can undo it exactly enough to trace.
import { H, sample, slab, type Cast } from './bake';
import type { FlavourName } from './flavours';
import type { Work, V3 } from './molds';

export const BUBBLES = 8;

/** A value on a spring, for turning and leaning. */
class Spring {
  v = 0; to = 0;
  constructor(public x = 0, private hz = 2.2, private zeta = 0.28) {}
  step(dt: number) { const w = this.hz * 6.283; this.v += (w * w * (this.to - this.x) - 2 * this.zeta * w * this.v) * dt; this.x += this.v * dt; }
}

export interface Pull { at: V3; to: V3; grip: number }
/** A way through the air: where to be, so many seconds after setting off. */
export interface Path { at(t: number): V3; end: number; t: number; done?: () => void }

/** What he feels. Only the furry ones show it (fur.ts). */
export type Mood = 'calm' | 'happy' | 'joy' | 'wink' | 'wow' | 'whee' | 'sleepy' | 'curious' | 'love';
/** What crosses his mind when nothing is going on. */
const MUSINGS: Mood[] = ['happy', 'curious', 'love', 'wink', 'happy', 'sleepy'];

const limit = (v: number, most: number) => Math.max(-most, Math.min(most, v));

export class Body {
  pos: V3 = [0, 0, 0]; vel: V3 = [0, 0, 0];
  /** Where he floats when nothing else is going on. */
  home: V3 = [0, 0, 0];
  /** How big he is when he is whole, and how much of him is here just now. */
  size = 1; part = 1;
  /** Held by the pointer. */
  held: V3 | null = null;
  pull: Pull | null = null;
  path: Path | null = null;
  /** For a piece pulled off by hand: where it floats, seen from his place. */
  off: V3 | null = null;
  /** How fast his place is being pushed sideways. He keeps up with that, and only wobbles when it changes. */
  along = 0;
  /** Just joined the row as somebody new: no need to fly there from the other end. */
  fresh = false;
  /** A thought: its dots come out of the student's head. How far they have come, 0 to 1, and where on the screen that is. */
  thought = false; /** Dust thrown up as it lands, and how far it has fallen to dust itself, 0 to 1. */ spray = 0; gone = 0; /** Which way that dust goes: 1 down, -1 up. */ lift = 1; born = 1; brain: [number, number] = [0, 0];
  /** It stands on a card, which has a shadow of its own. */
  carded = false;

  yaw = new Spring(0, 1.6, 0.35); pitch = new Spring(0, 2, 0.3); roll = new Spring(0, 2.1, 0.22);
  spin = 0; twirl = 0;
  /** Where the slow ripple around his rim has got to; kept in step with the shader. */
  wave = 0;
  look: [number, number] = [0, 0]; lookTo: [number, number] = [0, 0];
  blink = 0; happy = 0;
  /** 0 before his eyes have opened for the first time. */
  open = 1; private blinkIn = 1 + Math.random() * 3;

  mood: Mood = 'calm'; private moodFor = 2 + Math.random() * 4;

  // what it is made into: two casts and how far it has got from one to the other
  from: Cast; to: Cast; fromSlot = -1; toSlot = -1; morph = 1; round = 0;
  work: Work = 'hop'; busy = 0; fizz = 0;

  // colour, in linear light; tweened by the engine: what he lets through and what he glows with
  flavour: FlavourName = 'strawberry'; clear: V3 = [1, 1, 1]; sca: V3 = [1, 1, 1]; goo = 0.001; glow = 0;

  /** Stretch and shear, row by row, and their speeds. */
  a = new Float32Array(9); av = new Float32Array(9);
  /** Bend and bulge: per axis, the weights of xx yy zz xy yz zx. */
  q = new Float32Array(18); qv = new Float32Array(18);
  bub = new Float32Array(BUBBLES * 4); private bubAge = new Float32Array(BUBBLES);

  private phase = Math.random() * 6; private t = 0;

  // derived every frame, for the shader and for picking
  m = new Float32Array(9); mi = new Float32Array(9); rot = new Float32Array(9); at: V3 = [0, 0, 0]; reach = 1; tight = 1;

  constructor(public id: string, cast: Cast) {
    this.from = this.to = cast;
    for (let i = 0; i < BUBBLES; i++) this.newBubble(i, true);
  }

  get base() { return this.from.base + (this.to.base - this.from.base) * Math.min(1, Math.max(0, this.morph)); }

  get scale() { return Math.max(this.size * this.part, 0.001); }

  // ------------------------------------------------------------ pushes

  /** A knock at a point of the jelly (body space) with a velocity. */
  knock(at: V3, v: V3, size = 1) {
    const { av, qv } = this;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) av[i * 3 + j] += v[i] * at[j] * 1.5 * size;
      const f = v[i] * 1.3 * size, k = i * 6;
      qv[k] += f * (at[0] * at[0] - 0.2); qv[k + 1] += f * (at[1] * at[1] - 0.2); qv[k + 2] += f * (at[2] * at[2] - 0.2);
      qv[k + 3] += f * at[0] * at[1]; qv[k + 4] += f * at[1] * at[2]; qv[k + 5] += f * at[2] * at[0];
    }
  }

  /** Squash (positive) or stretch (negative). */
  squash(v: number) { this.av[4] -= v; this.av[0] += v * 0.5; this.av[8] += v * 0.5; this.qv[7] -= v * 0.25; }

  shiver(v: number) { v *= 0.5; for (let i = 0; i < 9; i++) this.av[i] += (Math.random() - 0.5) * v; for (let i = 0; i < 18; i++) this.qv[i] += (Math.random() - 0.5) * v * 0.8; }

  /** Feel something for a while. */
  feel(mood: Mood, seconds: number) { this.mood = mood; this.moodFor = seconds; }

  /** Follow a path. Resolves at the end of it. */
  fly(end: number, at: (t: number) => V3) { return new Promise<void>((done) => { this.held = null; this.path?.done?.(); this.path = { at, end, t: 0, done }; }); }

  // ------------------------------------------------------------ time

  step(dt: number, firm: number, calm: boolean) {
    this.t += dt;
    const { a, av, q, qv, pos, vel } = this, s = this.scale;
    const hz = (2 + 2.2 * firm) / Math.pow(Math.max(s, 0.2), 0.45), w = hz * 6.283, zeta = calm ? 0.45 : 0.15 + 0.08 * firm;

    // moving through the air
    const was: V3 = [vel[0], vel[1], vel[2]], way = this.path;
    if (way) {
      way.t += dt;
      const to = way.at(Math.min(way.t, way.end));
      for (let i = 0; i < 3; i++) { vel[i] = (to[i] - pos[i]) / dt; pos[i] = to[i]; }
      if (way.t >= way.end) { this.path = null; way.done?.(); }
    } else {
      const t = this.t + this.phase, bob = calm || this.held ? 0 : s, to = this.held ?? this.home, k = this.held ? 320 : 64, c = this.held ? 30 : 10.5;
      const drift: V3 = [0.024 * Math.sin(t * 0.83), 0.05 * Math.sin(t * 1.35) + 0.018 * Math.sin(t * 2.3), 0];
      for (let i = 0; i < 3; i++) {
        let f = (to[i] + drift[i] * bob - pos[i]) * k - (vel[i] - (i ? 0 : this.along)) * c;
        if (this.pull) f += (this.pull.to[i] - this.pull.at[i]) * this.pull.grip * 14;
        vel[i] += f * dt; pos[i] += vel[i] * dt;
      }
    }

    // a jolt leaves his edges behind, and speed draws him out along the way he is going
    const v2 = Math.hypot(...vel), k = Math.min(v2 * 0.05, 0.42) * 144 * dt;
    for (let i = 0; i < 3; i++) {
      const jolt = limit((vel[i] - was[i]) / dt, 60) * 0.95 * dt;
      for (let j = 0; j < 3; j++) { if (j !== i) qv[i * 6 + j] -= jolt; if (v2 > 0.1) av[i * 3 + j] += ((vel[i] * vel[j]) / (v2 * v2) - (i === j ? 1 / 3 : 0)) * k; }
    }

    if (this.pull) {
      const g: V3 = [this.pull.to[0] - this.pull.at[0], this.pull.to[1] - this.pull.at[1], this.pull.to[2] - this.pull.at[2]];
      const r = this.toRound(this.pull.at), k = (w * w * 0.5 * this.pull.grip * dt) / s, l = Math.hypot(...g), cap = l > 1.1 * s ? (1.1 * s) / l : 1;
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) av[i * 3 + j] += g[i] * cap * r[j] * k;
        qv[i * 6 + 1] += g[i] * cap * r[1] * r[1] * k * 0.4;
      }
    }

    // springs, and a slow breath
    const breath = calm ? 0 : 0.014 * Math.sin(this.t * 1.9);
    const c = 2 * zeta * w * (this.pull ? 4 : 1);
    for (let i = 0; i < 9; i++) { const r = i === 4 ? breath : i === 0 || i === 8 ? -breath * 0.5 : 0; av[i] += (w * w * (r - a[i]) - c * av[i]) * dt; }
    const wq = w * 1.5, cq = 2 * zeta * 1.3 * wq * (this.pull ? 3 : 1);
    for (let i = 0; i < 18; i++) { qv[i] += (-wq * wq * q[i] - cq * qv[i]) * dt; q[i] += qv[i] * dt; if (Math.abs(q[i]) > 0.24) { q[i] = Math.sign(q[i]) * 0.24; qv[i] *= -0.2; } }
    // jelly keeps its volume: what squashes one way bulges the other
    const tv = (av[0] + av[4] + av[8]) * 0.2; av[0] -= tv; av[4] -= tv; av[8] -= tv;
    for (let i = 0; i < 9; i++) {
      a[i] += av[i] * dt;
      const lim = i % 4 === 0 ? (a[i] < 0 ? 0.5 : 0.7) : 0.62;
      if (Math.abs(a[i]) > lim) { a[i] = Math.sign(a[i]) * lim; av[i] *= -0.25; }
    }
    const tr = (a[0] + a[4] + a[8]) * 0.12; a[0] -= tr; a[4] -= tr; a[8] -= tr;

    this.move(dt, calm);
  }

  /** Looking about, blinking and the motions of work. */
  private move(dt: number, calm: boolean) {
    const t = this.t + this.phase, b = calm ? 0 : this.busy;
    const idle = calm ? 0 : 1 - b;
    let yaw = -0.24 + this.look[0] * 0.24 + Math.sin(t * 0.7) * 0.26 * idle, pitch = -this.look[1] * 0.1 + Math.sin(t * 0.91 + 1) * 0.07 * idle, roll = Math.sin(t * 0.77) * 0.07 * idle;
    // he leans into where he is going
    roll -= limit(this.vel[0] * 0.055, 0.4); pitch += limit(this.vel[1] * 0.03, 0.25);
    if (b > 0) switch (this.work) {
      case 'scan': yaw += Math.sin(t * 1.7) * 0.5 * b; roll += Math.sin(t * 1.7 + 0.6) * 0.2 * b; break;
      case 'scribble': roll += (Math.sin(t * 11) * 0.09 + Math.sin(t * 2.1) * 0.14) * b; pitch += Math.sin(t * 7.3) * 0.06 * b; break;
      case 'spin': this.spin += dt * 1.5 * b; break;
      case 'rock': roll += Math.sin(t * 3) * 0.17 * b; yaw += Math.sin(t * 1.5) * 0.2 * b; break;
      case 'pump': if (Math.sin(t * 5.4) > 0.995) this.squash(1.5 * b); break;
      case 'hop': roll += Math.sin(t * 2.7) * 0.09 * b; break;
    }
    if (b > 0 && !this.held && !this.pull && this.work !== 'pump' && Math.sin(t * 2.7) > 0.9995) this.squash(1.3 * b);
    this.yaw.to = yaw; this.pitch.to = pitch; this.roll.to = roll;
    this.yaw.step(dt); this.pitch.step(dt); this.roll.step(dt);
    if (b <= 0 && this.spin) { const near = Math.round(this.spin / 6.283) * 6.283; this.spin += (near - this.spin) * Math.min(1, dt * 5); if (Math.abs(near - this.spin) < 0.002) this.spin = 0; }
    for (const i of [0, 1] as const) this.look[i] += (this.lookTo[i] - this.look[i]) * Math.min(1, dt * 7);
    this.moodFor -= dt;
    if (this.moodFor < 0) { if (this.mood !== 'calm' || calm) this.feel('calm', 2.5 + Math.random() * 4); else this.feel(MUSINGS[Math.floor(Math.random() * MUSINGS.length)], 1.3 + Math.random()); }
    this.blinkIn -= dt;
    if (this.blinkIn < 0) { this.blink = Math.min(1, this.blink + dt * 12); if (this.blinkIn < -0.12) this.blinkIn = Math.random() < 0.2 ? 0.16 : 2 + Math.random() * 4; } else this.blink = Math.max(0, this.blink - dt * 9);
  }

  // ------------------------------------------------------------ bubbles

  private newBubble(i: number, still = false) {
    const c = this.morph > 0.5 ? this.to : this.from;
    for (let n = 0; n < 8; n++) {
      const x = (Math.random() * 2 - 1) * 0.8, y = still ? (Math.random() * 2 - 1) * 0.8 : c.base + 0.15 + Math.random() * 0.4, z = (Math.random() * 2 - 1) * 0.4;
      const d = c.vol ? sample(c.vol, x, y, z) : slab(x, y, z, 0);
      if (d < -0.14) { this.bub.set([x, y, z, (0.012 + Math.random() ** 3 * 0.034)], i * 4); this.bubAge[i] = still ? 1 : 0; return; }
    }
    this.bub[i * 4 + 3] = 0; this.bubAge[i] = 0;
  }

  bubbles(dt: number) {
    const c = this.morph > 0.5 ? this.to : this.from;
    for (let i = 0; i < BUBBLES; i++) {
      const k = i * 4;
      this.bubAge[i] = Math.min(1, this.bubAge[i] + dt * 3);
      if (this.fizz > 0.01) { this.bub[k + 1] += dt * this.fizz * (0.5 + 9 * this.bub[k + 3]); this.bub[k] += Math.sin(this.t * 6 + i) * dt * 0.05 * this.fizz; }
      const d = c.vol ? sample(c.vol, this.bub[k], this.bub[k + 1], this.bub[k + 2]) : slab(this.bub[k], this.bub[k + 1], this.bub[k + 2], 0);
      if (d > -0.07 || this.bub[k + 3] === 0) { if (this.fizz > 0.01 || Math.random() < dt) this.newBubble(i); }
    }
  }
  bubbleSize(i: number) { return this.bub[i * 4 + 3] * this.bubAge[i] * (1 - 0.9 * this.round); }

  // ------------------------------------------------------------ geometry

  /** Work out this frame's matrices. */
  settle() {
    const { a, m, mi, rot, q } = this, s = this.scale;
    for (let i = 0; i < 9; i++) m[i] = a[i] + (i % 4 === 0 ? 1 : 0);
    let det = m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
    det = Math.max(det, 0.2);
    const f = 1 / Math.cbrt(det); for (let i = 0; i < 9; i++) m[i] *= f;
    mi[0] = m[4] * m[8] - m[5] * m[7]; mi[1] = m[2] * m[7] - m[1] * m[8]; mi[2] = m[1] * m[5] - m[2] * m[4];
    mi[3] = m[5] * m[6] - m[3] * m[8]; mi[4] = m[0] * m[8] - m[2] * m[6]; mi[5] = m[2] * m[3] - m[0] * m[5];
    mi[6] = m[3] * m[7] - m[4] * m[6]; mi[7] = m[1] * m[6] - m[0] * m[7]; mi[8] = m[0] * m[4] - m[1] * m[3];

    const y = this.yaw.x + this.spin + this.twirl, p = this.pitch.x, r = this.roll.x;
    const cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r);
    // Rz(roll) Rx(pitch) Ry(yaw)
    rot.set([cr * cy - sr * sp * sy, -sr * cp, cr * sy + sr * sp * cy, sr * cy + cr * sp * sy, cr * cp, sr * sy - cr * sp * cy, -cp * sy, sp, cp * cy]);

    this.at = [this.pos[0], this.pos[1], this.pos[2]];

    // how much the inverse can shorten distances, so the tracer never steps through the skin
    let v: V3 = [0.5, 0.7, 0.5], big = 1;
    for (let n = 0; n < 5; n++) {
      const u: V3 = [mi[0] * v[0] + mi[1] * v[1] + mi[2] * v[2], mi[3] * v[0] + mi[4] * v[1] + mi[5] * v[2], mi[6] * v[0] + mi[7] * v[1] + mi[8] * v[2]];
      const w: V3 = [mi[0] * u[0] + mi[3] * u[1] + mi[6] * u[2], mi[1] * u[0] + mi[4] * u[1] + mi[7] * u[2], mi[2] * u[0] + mi[5] * u[1] + mi[8] * u[2]];
      const l = Math.hypot(...w) || 1; big = Math.sqrt(l); v = [w[0] / l, w[1] / l, w[2] / l];
    }
    let qn = 0; for (let i = 0; i < 18; i++) qn += q[i] * q[i];
    qn = Math.sqrt(qn);
    this.tight = (s / big) * Math.max(0.45, 1 - 0.9 * qn);
    let mx = 0; for (let i = 0; i < 9; i++) mx += a[i] * a[i];
    this.reach = s * ((this.from.vol || this.to.vol ? 1.46 : 1.08) + Math.sqrt(mx) + qn * 0.9);
  }

  /** Body space to wobbled space (both unscaled and centred). */
  bend(r: V3): V3 {
    const { m, q } = this, l = Math.max(1, Math.hypot(...r) / H), x = r[0] / l, y = r[1] / l, z = r[2] / l;
    const out: V3 = [0, 0, 0];
    for (let i = 0; i < 3; i++) { const k = i * 6; out[i] = m[i * 3] * r[0] + m[i * 3 + 1] * r[1] + m[i * 3 + 2] * r[2] + q[k] * x * x + q[k + 1] * y * y + q[k + 2] * z * z + q[k + 3] * x * y + q[k + 4] * y * z + q[k + 5] * z * x; }
    return out;
  }

  /** World to body space, before turning: the same steps as the shader. */
  toRound(p: V3): V3 {
    const { mi, q, at } = this, s = this.scale, x = (p[0] - at[0]) / s, y = (p[1] - at[1]) / s, z = (p[2] - at[2]) / s;
    const r: V3 = [mi[0] * x + mi[1] * y + mi[2] * z, mi[3] * x + mi[4] * y + mi[5] * z, mi[6] * x + mi[7] * y + mi[8] * z];
    const l = Math.max(1, Math.hypot(...r) / H), u = r[0] / l, v = r[1] / l, w = r[2] / l, d: V3 = [0, 0, 0];
    for (let i = 0; i < 3; i++) { const k = i * 6; d[i] = q[k] * u * u + q[k + 1] * v * v + q[k + 2] * w * w + q[k + 3] * u * v + q[k + 4] * v * w + q[k + 5] * w * u; }
    return [r[0] - (mi[0] * d[0] + mi[1] * d[1] + mi[2] * d[2]), r[1] - (mi[3] * d[0] + mi[4] * d[1] + mi[5] * d[2]), r[2] - (mi[6] * d[0] + mi[7] * d[1] + mi[8] * d[2])];
  }
  toCast(r: V3): V3 { const R = this.rot; return [R[0] * r[0] + R[3] * r[1] + R[6] * r[2], R[1] * r[0] + R[4] * r[1] + R[7] * r[2], R[2] * r[0] + R[5] * r[1] + R[8] * r[2]]; }
  fromCast(c: V3): V3 { const R = this.rot; return [R[0] * c[0] + R[1] * c[1] + R[2] * c[2], R[3] * c[0] + R[4] * c[1] + R[5] * c[2], R[6] * c[0] + R[7] * c[1] + R[8] * c[2]]; }
  toWorld(c: V3): V3 { const b = this.bend(this.fromCast(c)), s = this.scale; return [this.at[0] + s * b[0], this.at[1] + s * b[1], this.at[2] + s * b[2]]; }

  /** Distance from a world point to the skin. */
  distance(p: V3) {
    const c = this.toCast(this.toRound(p)), one = (k: Cast) => (k.vol ? sample(k.vol, c[0], c[1], c[2]) : slab(c[0], c[1], c[2], this.wave));
    const m = this.morph, d = m <= 0 ? one(this.from) : m >= 1 ? one(this.to) : one(this.from) * (1 - m) + one(this.to) * m;
    return d * this.tight;
  }

  /** The eyes in body space, part way between two faces while changing shape. */
  eyes(): { at: [V3, V3]; r: number } {
    const m = Math.min(1, Math.max(0, this.morph)), k = m * m * (3 - 2 * m), dx = this.look[0] * 0.05, dy = this.look[1] * 0.05;
    const one = (i: 0 | 1): V3 => {
      const a = this.from.eyes[i], b = this.to.eyes[i];
      const c = this.fromCast([a[0] + (b[0] - a[0]) * k + dx, a[1] + (b[1] - a[1]) * k + dy, a[2] + (b[2] - a[2]) * k]);
      return c;
    };
    return { at: [one(0), one(1)], r: (this.from.eyeR + (this.to.eyeR - this.from.eyeR) * k) * this.open };
  }
}
