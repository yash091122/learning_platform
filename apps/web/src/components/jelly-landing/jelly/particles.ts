// Draws him as a cloud of glowing particles (/landing-new-4). The shapes, the springs, the pulling and the splitting are the
// engine's; this scatters dots over whatever shape he is and lets them fly to the next one. The wall and its word are
// painted by Flat on the canvas below, and the dots by WebGL on a clear one above it.
import { castHere, RES, H, ROUND, sample, slab, type Cast } from './bake';
import type { Body } from './body';
import { Flat, type Scene } from './flat';
import { FLAVOURS, type FlavourName } from './flavours';
import type { Mold, V3 } from './molds';

/** The most dots one of him is made of, and the numbers kept for each: where it is, and which way the skin faces there. */
const MOST = 52000, EACH = 6;
/** How long after a change every dot has surely arrived, in seconds. */
const SETTLED = 2.4;
/** How much larger the figure is than any other shape, and on a phone, where the hint is close below him. He grows down from the top of his head, which stays where it is. */
const GROWN = 1.3, GROWN_PHONE = 1.18, CROWN = 1.19;

/** Himself, when he is nobody else: a head on its shoulders, without a face. */
const FIGURE: Mold = {
  parts: [
    { t: 'rod', a: [0, 0.74, 0], b: [0, 0.32, 0], r: 0.45, r2: 0.25 },
    { t: 'rod', a: [0, 0.3, 0], b: [0, -0.2, 0], r: 0.2, k: 0.1 },
    { t: 'poly', pts: [[-0.16, -0.06], [0.16, -0.06], [0.94, -0.46], [1.1, -0.72], [1.12, -1.45], [-1.12, -1.45], [-1.1, -0.72], [-0.94, -0.46]], h: 0.26, e: 0.2, k: 0.16 },
  ],
};

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uView; uniform float uDpr; uniform vec3 uPtr; // the pointer: x, y, how much it is there
uniform float uSoft; // his body under the dots: how large its puffs are, 0 for the dots themselves
out vec4 vCol; out float vSize;
void show(vec2 px, float size, vec4 col){
  // near the pointer the dots stir and light up; his body stays whole
  vec2 d = px - uPtr.xy; float l = max(length(d), .001), near = uSoft > 0. ? 0. : smoothstep(130., 0., l) * uPtr.z;
  px += d / l * near * (1. - near) * 16.; col.a = min(col.a * (1. + 1.6 * near), 1.); size *= 1. + .35 * near;
  gl_Position = vec4(px.x / uView.x * 2. - 1., 1. - px.y / uView.y * 2., 0., 1.);
  gl_PointSize = vSize = max(size * uDpr, 1.); vCol = col;
}`;

/** The dots of his skin. */
const VS_SKIN = `${HEAD}
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aSeed;
uniform mat3 uTurn, uStretch; uniform vec3 uSq[3], uMix[3]; uniform vec2 uAt, uX, uY, uZ;
uniform vec3 uTint, uNight; uniform vec4 uHow; // time, dot size, gathered, glow
uniform float uFade; // the figure fades out below the shoulders
void main(){
  float t = uHow.x; vec3 p = aPos, n = normalize(aNor + 1e-4);
  // the skin breathes, and a few dots come loose and drift away
  p += n * (.01 * sin(dot(p, vec3(4., 5., 3.)) + t * 1.5) + .022 * (aSeed.x - .5));
  float loose = step(.985, aSeed.w), life = fract(aSeed.x + t * (.07 + .1 * aSeed.y));
  p += loose * n * life * .22;
  float seen = mix(1., smoothstep(-.86, -.2, aPos.y), uFade);
  p *= 1. - .2 * uHow.z;
  vec3 r = uTurn * p, l = clamp(r, -1.3, 1.3); n = uTurn * n;
  vec3 sq = l * l, xy = vec3(l.x * l.y, l.y * l.z, l.z * l.x);
  if (uSoft > 0.) r -= n * .045;
  vec3 v = uStretch * r;
  for (int i = 0; i < 3; i++) v[i] += dot(uSq[i], sq) + dot(uMix[i], xy);
  // the lamp is at the top left: it falls on the skin, and flat faces still run from light to dark across him
  float front = smoothstep(-.1, .25, n.z), lamp = .5 + .5 * dot(n, normalize(vec3(-.6, .7, .4)));
  float light = clamp(.5 * lamp + .5 * smoothstep(-1.25, 1.15, dot(r.xy, vec2(-.6, .8))), 0., 1.);
  vec3 col; float alpha, size;
  if (uSoft > 0.) {
    float side = 1. - smoothstep(.1, .8, n.z); // where he turns away, his own colour shines through
    col = mix(uNight, uTint, .04 + .74 * light * light + .2 * side * light);
    alpha = .85 * front * (1. - loose) * seen * seen * seen; size = uSoft;
  } else {
    float rim = smoothstep(.35, .98, 1. - abs(n.z)), sweep = pow(.5 + .5 * sin(dot(r.xy, vec2(1.5, -2.)) - t * .9), 3.);
    float spark = step(.988, aSeed.z), twinkle = spark * pow(.5 + .5 * sin(t * 2. + aSeed.x * 60.), 4.) * front;
    // few and fine in the middle, close together at the edge, and a slow gleam that passes over all of them
    float inner = front * (.1 + .5 * light * light + .3 * sweep) * (.25 + 1.2 * aSeed.y * aSeed.y);
    alpha = max(mix(inner, (.25 + .75 * light) * (.55 + .45 * aSeed.y), rim), max(twinkle, uHow.w)) * mix(1., .8 * sin(3.14 * life), loose) * seen;
    size = uHow.y * (.5 + .55 * aSeed.y * aSeed.y + .22 * rim + 1.1 * twinkle);
    col = mix(mix(uTint, vec3(1.), .5 + .5 * max(light, rim * .6)), uNight, loose); // off his body, a dot is dark to be seen
  }
  show(uAt + uX * v.x + uY * v.y + uZ * v.z, size, vec4(col, alpha));
}`;

/** Loose dots: the trail between two of him. */
const VS_MIST = `${HEAD}
layout(location=2) in vec4 aSeed;
uniform vec4 uEnds; uniform vec2 uShape; // from, to; thick here, thick there
uniform vec4 uTint; uniform vec2 uHow; // time, dot size
void main(){
  float a = aSeed.x * 6.2832, far = sqrt(aSeed.y), h = aSeed.z, apart = step(1., length(uEnds.zw - uEnds.xy));
  vec2 d = vec2(cos(a), sin(a)) * far;
  float r = mix(uShape.x, uShape.y, h) * (1. - .6 * sin(3.1416 * h) * apart);
  d += apart * .16 * vec2(sin(uHow.x * 3. + aSeed.w * 30.), cos(uHow.x * 2.6 + aSeed.w * 24.));
  show(mix(uEnds.xy, uEnds.zw, h * apart) + d * r, uHow.y * (.7 + .6 * aSeed.w), uTint);
}`;

const FS = `#version 300 es
precision highp float;
in vec4 vCol; in float vSize; out vec4 o; uniform float uSoft;
void main(){
  float d = length(gl_PointCoord - .5) * 2., a = vCol.a * (uSoft > 0. ? pow(max(1. - d * d, 0.), 2.) : 1. - smoothstep(max(1. - 2.4 / vSize, .1), 1., d));
  o = vec4(vCol.rgb * a, a);
}`;

type RGB = [number, number, number];
interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
/** One of him: his dots, where they are going, and his colours, which run into the next ones. */
interface Swarm {
  now: Float32Array; speed: Float32Array; to: Float32Array; count: number; age: number;
  cast: Cast; flavour: FlavourName; tint: RGB; night: RGB; fade: number;
  vao: WebGLVertexArrayObject; buffer: WebGLBuffer;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;
const breathe = () => new Promise<void>((done) => setTimeout(done));

/** Dots spread evenly over the skin of a shape, in no order: the first few hundred are as even as all of them. */
async function scatter(cast: Cast): Promise<Float32Array> {
  const step = (2 * H) / (RES - 1), at = (i: number) => -H + i * step, out = new Float32Array(MOST * EACH);
  let vol = cast.vol;
  if (!vol) { vol = new Float32Array(RES ** 3); for (let k = 0, n = 0; k < RES; k++) for (let j = 0; j < RES; j++) for (let i = 0; i < RES; i++) vol[n++] = slab(at(i), at(j), at(k), 0); }
  const skin: number[] = []; for (let n = 0; n < vol.length; n++) if (Math.abs(vol[n]) < step) skin.push(n);
  if (!skin.length) return out;
  const e = 0.02; let until = performance.now() + 6;
  for (let i = 0; i < MOST; i++) {
    const n = skin[Math.floor(Math.random() * skin.length)], p = [n % RES, Math.floor(n / RES) % RES, Math.floor(n / RES / RES)].map((v) => at(v + Math.random() - 0.5));
    let g = [0, 0, 1];
    for (let pass = 0; pass < 2; pass++) { // down onto the skin
      const [x, y, z] = p, d = sample(vol, x, y, z);
      g = [sample(vol, x + e, y, z) - d, sample(vol, x, y + e, z) - d, sample(vol, x, y, z + e) - d]; const l = Math.hypot(...g) || 1;
      for (let a = 0; a < 3; a++) { g[a] /= l; p[a] -= g[a] * d; }
    }
    out.set(p, i * EACH); out.set(g, i * EACH + 3);
    if (i % 500 === 0 && performance.now() > until) { await breathe(); until = performance.now() + 6; }
  }
  return out;
}

export class Particles extends Flat {
  readonly light = false;
  private top = document.createElement('canvas'); private gl: WebGL2RenderingContext | null;
  private skin!: Program; private mist!: Program; private loose!: WebGLVertexArrayObject; private seeds!: WebGLBuffer;
  private seed = Float32Array.from({ length: MOST * 4 }, Math.random);
  private clouds = new Map<Cast, Promise<void>>(); private spread = new Map<Cast, Float32Array>();
  private swarms = new Map<Body, Swarm>(); private spare: Swarm[] = [];
  private before = 0; private time = 0; private dpr = 1; private pointer = { x: -999, y: -999, there: 0, to: 0 };
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches; private off = new AbortController();

  constructor(under: HTMLCanvasElement) {
    super(under);
    const c = this.top; c.className = under.className; c.style.pointerEvents = 'none'; c.ariaHidden = 'true'; this.canvas.after(c);
    this.gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (this.gl) this.build(this.gl);
    const { signal } = this.off;
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.swarms.clear(); this.spare = []; }, { signal });
    c.addEventListener('webglcontextrestored', () => { if (this.gl) this.build(this.gl); }, { signal });
    // the dots make way for the mouse; a finger is for pulling
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !this.still) Object.assign(this.pointer, { x: e.clientX, y: e.clientY, to: e.buttons ? 0 : 1 }); }, { signal, passive: true });
    document.documentElement.addEventListener('pointerleave', () => { this.pointer.to = 0; }, { signal });
  }
  /** This browser can draw them. */
  get able() { return !!this.gl; }
  destroy() { super.destroy(); this.off.abort(); this.top.remove(); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; }
  resize(w: number, h: number, k: number) {
    super.resize(w, h, k);
    // dots are cheap: they are drawn finer than the wall
    const own = devicePixelRatio || 1; this.dpr = (k / Math.min(own, 1.5)) * Math.min(own, 2);
    this.top.width = Math.round(w * this.dpr); this.top.height = Math.round(h * this.dpr);
  }

  private build(gl: WebGL2RenderingContext) {
    const make = (vs: string): Program => {
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, FS]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
      gl.linkProgram(p);
      const u: Program['u'] = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    this.skin = make(VS_SKIN); this.mist = make(VS_MIST);
    this.seeds = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.seeds); gl.bufferData(gl.ARRAY_BUFFER, this.seed, gl.STATIC_DRAW);
    this.loose = gl.createVertexArray()!; gl.bindVertexArray(this.loose); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  // ------------------------------------------------------------ shapes

  async cast(mold: Mold): Promise<Cast> {
    const c = await castHere(mold); let p = this.clouds.get(c);
    if (!p) this.clouds.set(c, (p = (c.vol ? scatter(c) : castHere(FIGURE).then(scatter)).then((dots) => void this.spread.set(c, dots))));
    await p; return c;
  }
  async ready(mold: Mold) { await this.cast(mold); }

  // ------------------------------------------------------------ the dots

  private hatch(gl: WebGL2RenderingContext, b: Body, to: Float32Array): Swarm {
    const f = FLAVOURS[b.flavour], fresh = { to, count: 0, age: SETTLED, cast: b.to, flavour: b.flavour, tint: rgb(f.jelly), night: rgb(f.ink), fade: +!b.to.vol }, used = this.spare.pop();
    if (used) return Object.assign(used, fresh);
    const vao = gl.createVertexArray()!, buffer = gl.createBuffer()!, now = new Float32Array(MOST * EACH);
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, now.byteLength, gl.DYNAMIC_DRAW);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, EACH * 4, i * 12); }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.seeds); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    return { ...fresh, now, speed: new Float32Array(MOST * 3), vao, buffer };
  }

  /** Off to another shape: every dot is thrown a little outwards and round, and then finds its own new place. */
  private scare(s: Swarm) {
    const { now, speed, count, seed } = { ...s, seed: this.seed };
    for (let i = 0; i < count; i++) {
      const j = i * EACH, k = i * 3, out = 1.4 * seed[i * 4], round = 1.2 + 1.8 * seed[i * 4 + 1];
      speed[k] += now[j + 3] * out - now[j + 1] * round; speed[k + 1] += now[j + 4] * out + now[j] * round; speed[k + 2] += now[j + 5] * out;
    }
    s.age = 0;
  }

  /** Bring one of him up to date: what he is, how many dots that takes, and where they have got to. */
  private keep(gl: WebGL2RenderingContext, b: Body, wide: number, dt: number): Swarm | null {
    const to = this.spread.get(b.to) ?? this.spread.get(ROUND); if (!to) return null;
    let s = this.swarms.get(b); if (!s) this.swarms.set(b, (s = this.hatch(gl, b, to)));
    s.flavour = b.flavour; const f = FLAVOURS[b.flavour], run = this.still ? 1 : 1 - Math.exp(-dt * 6);
    for (const [c, hex] of [[s.tint, f.jelly], [s.night, f.ink]] as const) rgb(hex).forEach((v, i) => { c[i] += (v - c[i]) * run; }); s.fade += (+!b.to.vol - s.fade) * run;
    const had = s.count; let moved = false;
    if (s.to !== to) { s.to = to; if (this.still || wide < 2) s.count = 0; else this.scare(s); }
    const count = Math.round(clamp((wide / 200) ** 1.25, 0.05, 1) * MOST), { now, speed } = s;
    // dots that were not needed until now start out in place
    if (count > s.count) { now.set(to.subarray(s.count * EACH, count * EACH), s.count * EACH); speed.fill(0, s.count * 3, count * 3); moved = true; }
    s.count = count;
    if (s.age < SETTLED) {
      moved = true; s.age += dt; const face = 1 - Math.exp(-dt * 7), last = s.age >= SETTLED;
      for (let i = 0; i < Math.min(count, had); i++) {
        const j = i * EACH, k = i * 3, w = 5.5 + 7 * this.seed[i * 4 + 2], pull = w * w * dt, drag = Math.exp(-1.7 * w * dt);
        for (let a = 0; a < 3; a++) {
          if (last) { now[j + a] = to[j + a]; now[j + 3 + a] = to[j + 3 + a]; speed[k + a] = 0; continue; }
          speed[k + a] = (speed[k + a] + (to[j + a] - now[j + a]) * pull) * drag;
          now[j + a] += speed[k + a] * dt; now[j + 3 + a] += (to[j + 3 + a] - now[j + 3 + a]) * face;
        }
      }
    }
    if (moved) { gl.bindBuffer(gl.ARRAY_BUFFER, s.buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, now, 0, count * EACH); }
    return s;
  }

  // ------------------------------------------------------------ every frame

  draw(s: Scene) {
    super.draw({ ...s, strands: [], drops: [] });
    const gl = this.gl; if (!gl || gl.isContextLost()) return;
    const now = performance.now(), dt = Math.min(0.034, (now - this.before) / 1000), p = this.pointer; this.before = now;
    if (!this.still) this.time = (this.time + dt) % 3600;
    p.there += (p.to - p.there) * Math.min(1, dt * 7);
    gl.viewport(0, 0, this.top.width, this.top.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const [b, one] of this.swarms) if (!s.bodies.includes(b)) { this.swarms.delete(b); this.spare.push(one); }

    const core = s.bodies[0];
    for (const n of s.strands) this.trail(s, n.from, n.to, n.ra, n.rb, rgb(FLAVOURS[n.flavour].ink));
    for (const b of s.bodies.slice(1)) if (b.goo > 0.02) this.trail(s, core.at, b.at, core.scale * 0.4, b.scale * 0.5, rgb(FLAVOURS[b.flavour].ink));
    for (const b of [...s.bodies].sort((a, c) => a.at[2] - c.at[2])) this.figure(gl, b, s, dt);
  }

  private use(gl: WebGL2RenderingContext, { p, u }: Program) {
    gl.useProgram(p); gl.uniform2f(u.uView, this.w, this.h); gl.uniform1f(u.uDpr, this.dpr); gl.uniform3f(u.uPtr, this.pointer.x, this.pointer.y, this.pointer.there); return u;
  }

  private figure(gl: WebGL2RenderingContext, b: Body, s: Scene, dt: number) {
    const [x, y, u] = s.see(b.at), wide = b.scale * u; if (wide < 1) return;
    if (b.id === 'drop') return this.trail(s, b.at, b.at, b.scale, b.scale, rgb(FLAVOURS[b.flavour].ink)); // on its way to become the navigation
    const one = this.keep(gl, b, wide, dt); if (!one) return;
    const grown = 1 + ((this.w < 760 ? GROWN_PHONE : GROWN) - 1) * one.fade;
    // what one step along each axis is on the screen, from where he is
    const axis = (i: number) => { const p: V3 = [...b.at]; p[i] += b.scale * grown; const q = s.see(p); return [q[0] - x, q[1] - y] as const; };
    const at = this.use(gl, this.skin), q = b.q, part = (from: number) => new Float32Array([0, 6, 12].flatMap((r) => [q[r + from], q[r + from + 1], q[r + from + 2]]));
    gl.uniformMatrix3fv(at.uTurn, true, b.rot); gl.uniformMatrix3fv(at.uStretch, true, b.m); gl.uniform3fv(at.uSq, part(0)); gl.uniform3fv(at.uMix, part(3));
    gl.uniform2f(at.uAt, x, y + (grown - 1) * CROWN * wide); gl.uniform2f(at.uX, ...axis(0)); gl.uniform2f(at.uY, ...axis(1)); gl.uniform2f(at.uZ, ...axis(2));
    gl.uniform3fv(at.uTint, one.tint); gl.uniform3fv(at.uNight, one.night); gl.uniform1f(at.uFade, one.fade);
    gl.uniform4f(at.uHow, this.time, clamp(wide / 95, 1.2, 2.5), clamp(b.round), clamp(b.glow));
    gl.bindVertexArray(one.vao);
    // a dark body first, so the word behind him does not read through the dots
    const puffs = Math.min(one.count, 26000); // the fewer there are, the larger, so that they always close
    gl.uniform1f(at.uSoft, wide * grown * 0.13 * Math.min(Math.sqrt(26000 / puffs), 1.5)); gl.drawArrays(gl.POINTS, 0, puffs);
    gl.uniform1f(at.uSoft, 0); gl.drawArrays(gl.POINTS, 0, one.count);
  }

  private trail(s: Scene, from: V3, to: V3, ra: number, rb: number, tint: RGB) {
    const [x0, y0, u] = s.see(from), [x1, y1] = s.see(to), a = ra * u, b = rb * u; if (Math.max(a, b) < 0.6) return;
    this.puff([x0, y0, x1, y1], [a, b], tint, 0.85, 1.7, Math.round(clamp((a + b) * (Math.hypot(x1 - x0, y1 - y0) + a + b) * 0.3, 40, 5000)));
  }

  private puff(ends: [number, number, number, number], shape: [number, number], tint: RGB, alpha: number, size: number, count: number) {
    const gl = this.gl!, at = this.use(gl, this.mist);
    gl.uniform4f(at.uEnds, ...ends); gl.uniform2f(at.uShape, ...shape); gl.uniform4f(at.uTint, ...tint, alpha); gl.uniform2f(at.uHow, this.time, size);
    gl.bindVertexArray(this.loose); gl.drawArrays(gl.POINTS, 0, count);
  }

  /** He is on the canvas above. */
  protected body() {}
}
