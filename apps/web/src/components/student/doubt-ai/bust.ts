/* The agent's form: a faceless bust as a cloud of points, each with the direction its surface faces, and two eyes.
   From the Particle Agent component; one unit is a head's height, +y is up, +z is toward the viewer. */

export interface Shape {
  pos: Float32Array;
  nor: Float32Array;
}

type Vec3 = [number, number, number];

/** Seeded, so every visit draws the same figure. */
function mulberry(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Smoothstep; works with the edges in either order. */
function smooth(a: number, b: number, x: number) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/** A max() that rounds the crease where two profiles meet. */
function smoothMax(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

function normalize(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function collect(count: number, each: (i: number) => [Vec3, Vec3]): Shape {
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const [p, n] = each(i);
    pos.set(p, i * 3);
    nor.set(n, i * 3);
  }
  return { pos, nor };
}

/* ───────────────────────────── Bust ─────────────────────────────
 *
 * The default form: a faceless head, neck and shoulders.
 *
 * It is modelled as a stack of cross-sections. For every height y there is one
 * rounded outline, `rx` wide and `rz` deep; the head is an egg, the body is a
 * neck that flares into shoulders, and the two are merged with a smooth max
 * so the jaw runs into the neck without a crease. Shoulder sections are
 * squarer than head sections (a superellipse exponent above 2), which is the
 * difference between a torso and a lens.
 *
 * To change the character's proportions, change `section()`. Everything else
 * — sampling density and normals — follows from it. (The fade at the base
 * is the renderer's, not part of the form.)
 */

/*
 * PROPORTIONS, in head heights (the head runs from y = 0 at the chin to
 * y = 1 at the crown), set against the reference silhouette:
 *
 *   head width      0.77   widest about 40% of the way down from the crown
 *   neck width      0.32   and short: about 0.2 shows below the jaw
 *   shoulder width  1.6    reached about 0.5 below the chin
 *
 * The shoulders are a straight slope, not an S-curve: a fillet where it
 * leaves the neck, a rounded corner where it turns down into the arm. An
 * S-curve flattens at both ends and reads as a coat hanger.
 */
const BUST_TOP = 1;
const BUST_BOTTOM = -1.1;
/**
 * Lifts the figure so its middle, not its chin, sits on the origin. Exported
 * because the engine's shader needs to know where the chin ended up.
 */
export const BUST_LIFT = 0.05;

const NECK = 0.16;
const SHOULDER = 0.8;
/** Height at which the shoulders start to leave the neck. */
const COLLAR = -0.04;

function section(y: number) {
  // Head: an egg, widest above its middle and narrowing to the chin.
  const t = (y - 0.5) / 0.5;
  let hx = 0;
  let hz = 0;
  if (Math.abs(t) < 1) {
    const c = Math.sqrt(1 - t * t);
    hx = 0.365 * c * (1 + 0.42 * t);
    hz = 0.42 * c * (1 + 0.2 * t);
  }

  // Body: the neck, then a straight slope out to the shoulder.
  let bx = 0;
  let bz = 0;
  if (y < 0.3) {
    // The multiplier is how fast the shoulder widens as it drops: higher
    // means a flatter, higher shoulder; lower means a steeper, drooping one.
    const slope = NECK + (COLLAR - y) * 1.9;
    bx = -smoothMax(-smoothMax(NECK, slope, 0.16), -SHOULDER, 0.3);
    bz = NECK + 0.14 * smooth(COLLAR, COLLAR - 0.5, y);
  }

  return {
    // A tight blend, so the jaw stays a distinct shape in front of the neck.
    rx: smoothMax(hx, bx, 0.03),
    rz: smoothMax(hz, bz, 0.03),
    // The head sits a little forward of the spine.
    cz: -0.03 + 0.07 * smooth(-0.1, 0.25, y),
    // 2 is an ellipse; higher squares the corners off.
    n: 2 + 0.6 * smooth(COLLAR - 0.05, COLLAR - 0.55, y),
  };
}

function bustPoint(y: number, theta: number): Vec3 {
  const { rx, rz, cz, n } = section(y);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const e = 2 / n;
  return [
    rx * Math.sign(c) * Math.abs(c) ** e,
    y,
    cz + rz * Math.sign(s) * Math.abs(s) ** e,
  ];
}

/* ───────────────────────────── What the agent wears ─────────────────────────────
 *
 * Pinned-up hair with a flower in it, visor glasses, and loose curls by the ears. `gain` is
 * 0 for a surface the scene lights, or how much light the grain gives by itself.
 */

const HAIR: { at: Vec3; r: Vec3 }[] = [
  { at: [-0.17, 0.95, 0.01], r: [0.13, 0.15, 0.27] },
  { at: [-0.03, 1.02, 0.01], r: [0.15, 0.16, 0.28] },
  { at: [0.13, 0.99, 0.01], r: [0.13, 0.15, 0.27] },
  { at: [-0.27, 0.8, 0], r: [0.12, 0.16, 0.25] },
  { at: [0.27, 0.8, 0], r: [0.12, 0.16, 0.25] },
  { at: [-0.32, 0.64, 0], r: [0.095, 0.14, 0.22] },
  { at: [0.32, 0.64, 0], r: [0.095, 0.14, 0.22] },
  { at: [-0.345, 0.49, -0.02], r: [0.07, 0.11, 0.17] },
  { at: [0.345, 0.49, -0.02], r: [0.07, 0.11, 0.17] },
  { at: [-0.32, 0.36, -0.02], r: [0.06, 0.09, 0.13] },
  { at: [0.32, 0.36, -0.02], r: [0.06, 0.09, 0.13] },
];
const inHair = ([x, y, z]: Vec3, but = -1) => HAIR.some(({ at, r }, k) => k !== but && ((x - at[0]) / r[0]) ** 2 + ((y - at[1]) / r[1]) ** 2 + ((z - at[2]) / r[2]) ** 2 < 0.96);

export function buildBust(count: number): Shape {
  const rand = mulberry(7);

  // Spread points by surface area, not by height: the tops of the shoulders
  // are nearly horizontal, and sampling y evenly would leave them bare.
  const STEPS = 600;
  const dy = (BUST_TOP - BUST_BOTTOM) / STEPS;
  const cdf = new Float32Array(STEPS);
  let total = 0;
  for (let i = 0; i < STEPS; i++) {
    const a = section(BUST_TOP - i * dy);
    const b = section(BUST_TOP - (i + 1) * dy);
    const girth = a.rx + a.rz + b.rx + b.rz;
    const slope = Math.hypot(dy, (b.rx + b.rz - a.rx - a.rz) / 2);
    total += girth * slope;
    cdf[i] = total;
  }

  const EPS = 0.004;

  const pickPoint = (): [Vec3, Vec3] => {
    // Pick a strip by area.
    const pick = rand() * total;
    let lo = 0;
    let hi = STEPS - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < pick) lo = mid + 1;
      else hi = mid;
    }
    const y = BUST_TOP - (lo + rand()) * dy;

    // Pick an angle evenly along the outline. Even steps of theta bunch up at
    // the ends of a wide, shallow section — the shoulder tips — so reject in
    // proportion to how fast the outline is moving there.
    const { rx, rz } = section(y);
    const big = Math.max(rx, rz) || 1;
    let theta = 0;
    for (let tries = 0; tries < 12; tries++) {
      theta = rand() * Math.PI * 2;
      const speed = Math.hypot(rx * Math.sin(theta), rz * Math.cos(theta));
      if (rand() * big <= speed) break;
    }

    const p = bustPoint(y, theta);
    // The hair covers this part of the head.
    if (inHair(p)) return pickPoint();

    // Normal from two tangents, by finite difference.
    const a = bustPoint(y, theta + EPS);
    const b = bustPoint(y, theta - EPS);
    const c = bustPoint(y + EPS, theta);
    const d = bustPoint(y - EPS, theta);
    const tu: Vec3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const tv: Vec3 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    let n = normalize([
      tu[1] * tv[2] - tu[2] * tv[1],
      tu[2] * tv[0] - tu[0] * tv[2],
      tu[0] * tv[1] - tu[1] * tv[0],
    ]);
    // Point it outward (and, on the crown and shoulder tops, upward).
    const out = p[0] * n[0] + (Math.max(0, y - 0.5) + 0.05) * n[1] + (p[2] - section(y).cz) * n[2];
    if (out < 0) n = [-n[0], -n[1], -n[2]];

    p[1] += BUST_LIFT;
    return [p, n];
  };
  return collect(count, pickPoint);
}

/* ───────────────────────────── Eyes ─────────────────────────────
 *
 * A feature: two almond slits on the front of the head, each its own small
 * crowd of particles. The surface alone cannot draw them — an eye covers so
 * little of the bust that only a few dozen of its particles fall inside one
 * — so they get particles of their own, which the engine keeps dark until a
 * state opens the eyes.
 *
 * Positions are in the same space as the bust and lie just proud of its
 * surface, so the eyes turn and tilt with the head for free.
 */

/** Centre of the right eye (the left is its mirror) and the slit's half-size. */
export const EYE = {
  x: 0.15,
  y: BUST_LIFT + 0.47,
  halfWidth: 0.066,
  halfHeight: 0.02,
};

export function buildEyes(count: number): Shape {
  const rand = mulberry(83);
  return collect(count, (i) => {
    const side = i % 2 === 0 ? 1 : -1;

    // A point in an almond: full height in the middle, closing to a point at
    // each corner.
    let u = 0;
    let v = 0;
    do {
      u = rand() * 2 - 1;
      v = rand() * 2 - 1;
    } while (Math.abs(v) > (1 - u * u) ** 0.7);

    // `u` runs outward on both eyes, so the outer corners both lift.
    const x = side * (EYE.x + u * EYE.halfWidth);
    const y = EYE.y + v * EYE.halfHeight + 0.012 * u;

    // Onto the front of the head at that height.
    const { rx, rz, cz, n } = section(y - BUST_LIFT);
    const fx = Math.min(0.999, Math.abs(x) / rx);
    const depth = (1 - fx ** n) ** (1 / n);
    const z = cz + rz * depth + 0.006;

    return [[x, y, z], normalize([x / (rx * rx), 0, (rz * depth) / (rz * rz)])];
  });
}

/** The front of the head at (x, y), a little proud of it. */
function onFace(x: number, y: number, proud: number): Vec3 {
  const { rx, rz, cz } = section(y);
  return [x, y + BUST_LIFT, cz + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + proud];
}

/** A point of the visor, which bends less than the face behind it. */
const glass = (x: number, y: number): Vec3 => [x, y + BUST_LIFT, 0.46 - 0.9 * x * x];
/** Its upper and lower edge, `u` from -1 to 1 across it. */
const visor = (u: number) => ({
  top: 0.51 + 0.028 * (1 - u * u),
  bottom: 0.438 - 0.028 * Math.sin(Math.min(1, (1 - Math.abs(u)) * 1.25) * Math.PI * 0.5) + 0.046 * Math.exp(-((u / 0.17) ** 2)),
});

/** The flower's petals, from its middle: which way, how long, how wide. */
const PETALS = [
  [1.5, 0.25, 0.08],
  [0.62, 0.2, 0.08],
  [-0.62, 0.19, 0.075],
  [-1.75, 0.13, 0.05],
  [3.1, 0.13, 0.07],
];

export function buildLook(count: number): Shape & { gain: Float32Array } {
  const rand = mulberry(29);
  const bell = () => rand() + rand() + rand() - 1.5;
  const gain = new Float32Array(count);
  const front: Vec3 = [0, 0, 1];
  /** Mostly faint, now and then a bright one. */
  const spark = (low: number, high: number) => low + (high - low) * rand() ** 4;
  const shape = collect(count, (i) => {
    const part = i / count;

    if (part < 0.42) {
      // Hair: the outside of many overlapping waves.
      for (;;) {
        const k = Math.floor(rand() * HAIR.length);
        const { at, r } = HAIR[k];
        const d = normalize([bell(), bell(), bell()]);
        const p: Vec3 = [at[0] + d[0] * r[0], at[1] + d[1] * r[1], at[2] + d[2] * r[2]];
        const s = section(p[1]);
        const inHead = p[1] < 1 && (p[0] / s.rx) ** 2 + ((p[2] - s.cz) / s.rz) ** 2 < 0.96;
        if (inHair(p, k) || inHead) continue;
        return [[p[0], p[1] + BUST_LIFT, p[2]], normalize([d[0] / r[0], d[1] / r[1], d[2] / r[2]])];
      }
    }
    if (part < 0.47) {
      // The hairline: a soft arc from temple to temple.
      const x = (rand() * 2 - 1) * 0.34;
      gain[i] = spark(0.12, 0.8);
      return [onFace(x, 0.95 - 2.9 * x * x + bell() * 0.014, 0.012), front];
    }
    if (part < 0.72) {
      // The flower: ruffled petals, brightest along their veins and at the heart.
      const [turn, long, wide] = PETALS[Math.floor(rand() * PETALS.length)];
      const along = rand() ** 0.75;
      const vein = rand() < 0.2;
      const off = vein ? bell() * 0.008 : (rand() * 2 - 1) * Math.sin(Math.PI * along ** 1.5 * 0.94) ** 0.7 * wide * (1 + 0.12 * Math.sin(along * 26 + turn));
      const reach = along * long;
      gain[i] = vein ? spark(0.2, 0.95) * (1.1 - 0.6 * along) : spark(0.16, 0.85);
      const a = turn + Math.sin(along * 3) * 0.1;
      return [[0.27 + Math.cos(a) * reach - Math.sin(a) * off, 0.89 + BUST_LIFT + Math.sin(a) * reach + Math.cos(a) * off, 0.27 + along * 0.05 - Math.abs(off) * 0.4], front];
    }
    if (part < 0.8) {
      // The visor's frame, with a short arm at either end.
      gain[i] = 0.35 + 0.6 * rand();
      const t = rand();
      const side = rand() < 0.5 ? -1 : 1;
      const jitter = bell() * 0.0015;
      if (t < 0.09) return [glass(side * (0.283 + jitter), 0.438 + rand() * 0.072), front];
      if (t < 0.14) return [glass(side * (0.283 + rand() * 0.026), 0.5 + jitter), front];
      const u = rand() * 2 - 1;
      const { top, bottom } = visor(u);
      return [glass(u * 0.283, t < 0.62 ? top - rand() ** 2 * 0.01 : bottom + jitter), front];
    }
    if (part < 0.92) {
      // Its glass: full of small lights, more of them under the upper edge.
      gain[i] = spark(0.16, 0.7);
      const u = rand() * 2 - 1;
      const { top, bottom } = visor(u);
      return [glass(u * 0.28, top - (top - bottom) * rand() ** 1.25), front];
    }
    const side = i % 2 ? 1 : -1;
    if (part < 0.96) {
      // Curls that have come loose, two a side.
      const second = rand() < 0.4;
      const t = rand();
      gain[i] = spark(0.14, 0.85);
      const x = second ? 0.27 + 0.016 * Math.sin(t * 12 + 2) : 0.325 + 0.026 * Math.sin(t * 13 + 0.6) - 0.01 * t;
      return [[side * (x + bell() * 0.006), 0.32 - t * (second ? 0.26 : 0.42) + BUST_LIFT, 0.08], front];
    }
    const t = rand();
    if (part < 0.98) {
      // The chin, in front of the neck.
      gain[i] = spark(0.1, 0.7);
      const x = side * t * 0.2;
      return [[x, 0.005 + 3.6 * x * x + bell() * 0.014 + BUST_LIFT, 0.24 - x * x * 3], front];
    }
    // The edges of a collar, open at the neck.
    gain[i] = spark(0.06, 0.45);
    return [onFace(side * (0.215 - 0.03 * Math.sin(t * 3) - 0.13 * t ** 3 + bell() * 0.006), -0.12 - t * 0.5, 0.012), front];
  });
  return { ...shape, gain };
}
