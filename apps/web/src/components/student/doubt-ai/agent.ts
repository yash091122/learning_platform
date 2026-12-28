/* The agent: about 80,000 grains on springs, drawn in one WebGL call. The springs (here) decide where each grain is:
   loose dust, a sentence, or the bust. The shader decides what the bust is doing. From the Particle Agent component. */

import { buildBust, buildEyes, buildLook } from "./bust";
import { FRAG, VERT } from "./shader";

export type AgentState = "idle" | "listening" | "thinking" | "voice" | "research" | "review" | "analyse" | "reading" | "speaking" | "streaming" | "error" | "asleep";

/** Where the figure stands: its middle and the height of its head, in CSS pixels of the canvas. */
export type Spot = { cx: number; cy: number; unit: number };
/** Pairs of x, y in CSS pixels of the canvas. */
export type Points = Float32Array;

const PATTERNS = {
  listening: "uListen",
  thinking: "uThink",
  research: "uGrid",
  review: "uRows",
  analyse: "uBars",
  voice: "uVoice",
  reading: "uEyes",
  speaking: "uSpeak",
  error: "uGlitch",
  asleep: "uSleep",
  streaming: "uShed",
} as const;
const NAMES = Object.keys(PATTERNS) as (keyof typeof PATTERNS)[];

/** How the head is held, in radians (positive pitch looks down), and how much it still follows the pointer. */
const REST = { yaw: 0, pitch: 0, roll: 0, follow: 1 };
const POSE: Partial<Record<AgentState, typeof REST>> = {
  listening: { yaw: 0, pitch: 0.16, roll: 0, follow: 0.5 },
  thinking: { yaw: 0.34, pitch: -0.16, roll: 0, follow: 0.15 },
  voice: { yaw: 0, pitch: 0.05, roll: 0.12, follow: 0.2 },
  reading: { yaw: 0, pitch: 0.1, roll: 0, follow: 0.45 },
  error: { yaw: 0, pitch: 0.04, roll: -0.1, follow: 0.3 },
  asleep: { yaw: 0, pitch: 0.34, roll: 0.1, follow: 0 },
  streaming: { yaw: 0.25, pitch: -0.04, roll: 0, follow: 0.3 },
};

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(shader));
  return shader;
}

export type Agent = NonNullable<ReturnType<typeof createAgent>>;

/** Null where WebGL is missing: the page works without the figure. `still` is reduced motion: settled frames, no loop. */
export function createAgent(canvas: HTMLCanvasElement, still: boolean, level: { readonly current: number }) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  const program = gl?.createProgram();
  if (!gl || !program) return null;
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  /* ── The form ── */
  const small = innerWidth < 640;
  const bust = buildBust(small ? 26000 : 60000);
  const eyes = buildEyes(small ? 1200 : 2400);
  const look = buildLook(small ? 8000 : 17000);
  const join = (key: "pos" | "nor") => {
    const all = new Float32Array(bust[key].length + eyes[key].length + look[key].length);
    all.set(bust[key]);
    all.set(eyes[key], bust[key].length);
    all.set(look[key], bust[key].length + eyes[key].length);
    return all;
  };
  const home = join("pos");
  const nor = join("nor");
  const count = home.length / 3;
  const kind = new Float32Array(count);
  kind.fill(1, bust.pos.length / 3, count - look.gain.length);
  look.gain.forEach((g, i) => (kind[count - look.gain.length + i] = g ? 2 + g : 0));

  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  /** Where the springs pull each grain just now. */
  const goal = new Float32Array(count * 3);
  /** The spread is what staggers arrivals. */
  const stiff = Float32Array.from({ length: count }, () => 14 + Math.random() * 26);
  const seed = Float32Array.from({ length: count * 3 }, () => Math.random());

  const attribute = (name: string, data: Float32Array, size = 3, usage: number = gl.STATIC_DRAW) => {
    const buffer = gl.createBuffer();
    const at = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
    return buffer;
  };
  attribute("aHome", home);
  attribute("aNor", nor);
  attribute("aSeed", seed);
  attribute("aKind", kind, 1);
  const posBuffer = attribute("aPos", pos, 3, gl.DYNAMIC_DRAW);

  const names = ["uCenter", "uScale", "uSize", "uTime", "uBody", "uHead", "uRoll", "uPointer", "uRipple", "uLevel", "uDensity", "uFlare"] as const;
  const u = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)])) as Record<(typeof names)[number], WebGLUniformLocation | null>;
  const uPattern = NAMES.map((n) => gl.getUniformLocation(program, PATTERNS[n]));

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /* ── What changes ── */
  let state: AgentState = "idle";
  let gathered = false;
  let size = { w: 0, h: 0 };
  let spot: Spot = { cx: 0, cy: 0, unit: 100 };
  let dpr = 1;
  let time = 0;
  const weights = NAMES.map(() => 0);
  const head = { ...REST };
  const eye = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0, on: false };
  const near = { x: 0, y: 0, z: 0 };
  const ring = { age: 100, strength: 0 };
  let loud = 0;
  let flare = 0;

  const toUnits = (x: number, y: number) => [(x - spot.cx) / spot.unit, (spot.cy - y) / spot.unit];
  /** Dust fills the whole canvas, wherever the figure would stand. */
  const scatter = () => {
    for (let i = 0; i < count; i++) {
      const [x, y] = toUnits(seed[i * 3 + 1] * size.w, seed[i * 3 + 2] * size.h);
      goal[i * 3] = x;
      goal[i * 3 + 1] = y;
      goal[i * 3 + 2] = 0;
    }
  };

  const step = (dt: number) => {
    const damp = Math.exp(-dt * 7);
    for (let i = 0; i < count; i++) {
      const k = stiff[i] * dt;
      for (let j = i * 3, end = j + 3; j < end; j++) {
        const v = (vel[j] + (goal[j] - pos[j]) * k) * damp;
        vel[j] = v;
        pos[j] += v * dt;
      }
    }
    const ease = Math.min(1, dt * 2.6);
    NAMES.forEach((n, i) => (weights[i] += ((state === n ? 1 : 0) - weights[i]) * ease));
    const pose = POSE[state] ?? REST;
    for (const k of ["yaw", "pitch", "roll", "follow"] as const) head[k] += (pose[k] - head[k]) * ease;
    if (gathered) flare += (1 - flare) * ease;

    const heard = state === "voice" ? clamp(level.current, 0, 1) : 0;
    loud += (heard - loud) * Math.min(1, dt * (heard > loud ? 20 : 6));

    const [x, y] = toUnits(pointer.x, pointer.y);
    near.z += ((pointer.on && state === "idle" ? 1 : 0) - near.z) * Math.min(1, dt * 5);
    near.x += (x - near.x) * Math.min(1, dt * 12);
    near.y += (y - near.y) * Math.min(1, dt * 12);
    const lazy = Math.min(1, dt * 3);
    eye.x += ((pointer.on ? clamp(x / 3.5, -1, 1) : 0) - eye.x) * lazy;
    eye.y += ((pointer.on ? clamp(-y / 3, -1, 1) : 0) - eye.y) * lazy;
    ring.age += dt;
  };

  const draw = () => {
    if (!size.w) return;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uCenter, (spot.cx / size.w) * 2 - 1, 1 - (spot.cy / size.h) * 2);
    gl.uniform2f(u.uScale, (spot.unit * 2) / size.w, (spot.unit * 2) / size.h);
    gl.uniform1f(u.uSize, Math.max(1, spot.unit * 0.0052) * dpr);
    gl.uniform1f(u.uDensity, clamp(spot.unit / 220, 0.3, 1));
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uFlare, flare);
    gl.uniform2f(u.uHead, head.yaw + eye.x * 0.5 * head.follow, head.pitch + eye.y * 0.24 * head.follow);
    gl.uniform2f(u.uBody, eye.x * 0.12 * head.follow + Math.sin(time * 0.4) * 0.05, eye.y * 0.05 * head.follow + Math.sin(time * 0.31) * 0.02);
    gl.uniform1f(u.uRoll, head.roll);
    gl.uniform1f(u.uLevel, loud);
    gl.uniform3f(u.uPointer, near.x, near.y, near.z);
    gl.uniform2f(u.uRipple, ring.age, ring.strength);
    uPattern.forEach((at, i) => gl.uniform1f(at, weights[i]));
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
    gl.drawArrays(gl.POINTS, 0, count);
  };
  /** Without a loop there is nothing to ease through: jump to where everything was going. */
  const settle = () => {
    pos.set(goal);
    flare = gathered ? 1 : 0;
    NAMES.forEach((n, i) => (weights[i] = state === n ? 1 : 0));
    Object.assign(head, POSE[state] ?? REST);
    draw();
  };

  let raf = 0;
  let last = 0;
  const tick = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    time += dt;
    step(dt);
    draw();
    raf = requestAnimationFrame(tick);
  };
  const watcher = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (!e.isIntersecting || still) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  });
  watcher.observe(canvas);

  return {
    setState(next: AgentState) {
      state = next;
      if (still) settle();
    },
    look(x: number, y: number, on: boolean) {
      Object.assign(pointer, { x, y, on });
    },
    /** A ring of light from the face: one per keystroke. */
    ripple(strength: number) {
      Object.assign(ring, { age: 0, strength });
    },
    /** Moves the figure. No grain jumps: each is left where it is on the page and flies to its new place. */
    place(w: number, h: number, next: Spot) {
      dpr = Math.min(devicePixelRatio || 1, 2);
      if (size.w !== w || size.h !== h) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      const first = !size.w;
      const by = spot.unit / next.unit;
      const dx = (spot.cx - next.cx) / next.unit;
      const dy = (next.cy - spot.cy) / next.unit;
      if (!first)
        for (let j = 0; j < count * 3; j += 3) {
          pos[j] = pos[j] * by + dx;
          pos[j + 1] = pos[j + 1] * by + dy;
          pos[j + 2] *= by;
        }
      size = { w, h };
      spot = next;
      if (!gathered) scatter();
      if (first) pos.set(goal);
      if (still) settle();
    },
    /** Half the grains leave for a sentence: they start on `from` and float to `to` (the same letters, larger). */
    spell(from: Points, to: Points) {
      const n = from.length / 2;
      if (!n || still) return;
      flare = 1;
      for (let i = 0; i < count; i++) {
        const j = i * 3;
        if (seed[j] < 0.5) {
          // whoever stays is knocked loose
          if (gathered) for (let a = 0; a < 3; a++) vel[j + a] += nor[j + a] * (0.6 + Math.random() * 1.2);
          continue;
        }
        const k = Math.floor(Math.random() * n) * 2;
        const a = toUnits(from[k], from[k + 1]);
        const b = toUnits(to[k] + Math.random() - 0.5, to[k + 1] + Math.random() - 0.5);
        for (let q = 0; q < 3; q++) {
          pos[j + q] = a[q] ?? 0;
          goal[j + q] = b[q] ?? 0;
          vel[j + q] = 0;
        }
      }
    },
    /** Every grain goes to its place on the figure. */
    gather() {
      gathered = true;
      goal.set(home);
      if (still) settle();
    },
    destroy() {
      cancelAnimationFrame(raf);
      watcher.disconnect();
    },
  };
}
