// Draws him as a cloud of glowing particles (/landing-new-4). The shapes, the springs, the pulling and the splitting are the
// engine's; this scatters dots over whatever shape he is and lets them fly to the next one. The wall and its word are
// painted by Flat on the canvas below, and the dots by WebGL on a clear one above it.
import { castHere, RES, H, ROUND, sample, slab, type Cast } from './bake';
import type { Body } from './body';
import { Flat, type Scene } from './flat';
import { FLAVOURS, GRAIN_LOOKS, PASTEL, type Grains, type FlavourName } from './flavours';
import type { Mold, V3 } from './molds';
import { paper } from './papers';
import { Clouds, type Thought } from './thought';
import { grainsOf, Portrait } from './portrait';
import { drawingFor, objectFor } from './objects';
import { DYED, FS_PICTURE, picture, Pictures, VS_PICTURE, type Picture } from './pictures';
import { Satin } from './satin';
import { skinOf, type Skin } from './skin';
import type { Box } from './wall';
import { Windows, type Pane } from './window';

/** The most dots one of him is made of, and the numbers kept for each: where it is, and which way the skin faces there. */
const MOST = 52000, EACH = 6;
/** How long after a change every dot has surely arrived, in seconds. */
const SETTLED = 2.4;
/** How much larger the figure is than any other shape, and on a phone, where the hint is close below him. He grows down from the top of his head, which stays where it is. */
const GROWN = 1.3, GROWN_PHONE = 1.18, CROWN = 1.19;
/** Among the pieces round a photo he is seen whole, so he is a little smaller. */
const WHOLE = 0.84;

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
uniform vec3 uTint, uInk; uniform vec4 uHow; // time, dot size, gathered, glow
uniform float uFade; // the figure fades out below the shoulders
uniform float uDust; // how much of the dots there is to see
uniform vec2 uTrail; uniform float uSpray, uGone, uLift, uWide; // what falls behind him as he drops, the dust as he lands, and how far he has fallen to dust
uniform float uBorn; uniform vec2 uBrain; // how far he has come out of the student's head, and where that is
uniform float uGrain, uOnRed; // 1: grains of light by night, 2: of ink by day, 3: off a drawing. The mouse is the lamp. On a red card nothing is red
void main(){
  float t = uHow.x; vec3 p = aPos, n = uGrain > 2.5 ? vec3(0., 0., 1.) : normalize(aNor + 1e-4);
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
    col = mix(uInk, uTint, .04 + .74 * light * light + .2 * side * light);
    alpha = .85 * front * (1. - loose) * seen * seen * seen; size = uSoft;
  } else {
    float rim = smoothstep(.35, .98, 1. - abs(n.z)), sweep = pow(.5 + .5 * sin(dot(r.xy, vec2(1.5, -2.)) - t * .9), 3.);
    float spark = step(.988, aSeed.z), twinkle = spark * pow(.5 + .5 * sin(t * 2. + aSeed.x * 60.), 4.) * front;
    // few and fine in the middle, close together at the edge, and a slow gleam that passes over all of them
    float inner = front * (.1 + .5 * light * light + .3 * sweep) * (.25 + 1.2 * aSeed.y * aSeed.y);
    alpha = max(mix(inner, (.25 + .75 * light) * (.55 + .45 * aSeed.y), rim), max(twinkle, uHow.w)) * mix(1., .8 * sin(3.14 * life), loose) * seen;
    size = uHow.y * (.5 + .55 * aSeed.y * aSeed.y + .22 * rim + 1.1 * twinkle);
    col = mix(mix(uTint, vec3(1.), .5 + .5 * max(light, rim * .6)), uInk, loose); // off his body, a dot is dark to be seen
  }
  vec2 px = uAt + uX * v.x + uY * v.y + uZ * v.z;
  if (uGrain > 0.) {
    vec2 to = (uPtr.xy - px) / 260.; float inlay = step(2.5, length(aNor)), edge = step(1.5, length(aNor)) - inlay, rim = smoothstep(.3, .95, 1. - abs(n.z));
    float falls = uPtr.z * max(dot(n, normalize(vec3(to.x, -to.y, .7))), 0.) / (1. + dot(to, to)), sweep = pow(.5 + .5 * sin(dot(r.xy, vec2(1.5, -2.)) - t * .9), 6.);
    float twinkle = step(.985, aSeed.z) * pow(.5 + .5 * sin(t * 2. + aSeed.x * 60.), 4.) * front, gleam = .6 * falls + .4 * sweep;
    alpha = front * (.16 + .5 * light * light + .8 * gleam) * (.25 + .85 * aSeed.y) + edge * (.8 + .5 * light) + .6 * rim + inlay * 1.2;
    size = uHow.y * (.62 + .4 * aSeed.y * aSeed.y + .2 * inlay + .16 * edge + .9 * twinkle);
    if (uGrain < 1.5) col = mix(uTint, vec3(1., .97, .96), clamp(inlay + .7 * edge + gleam + twinkle, 0., 1.));
    else if (uGrain > 2.5) {
      vec3 dye = clamp(aNor - ${DYED}., 0., 1.); dye = mix(dye, vec3(1.), uOnRed * smoothstep(.2, .5, dye.r - dye.g));
      col = mix(uTint, dye, smoothstep(${DYED - 1}.2, ${DYED - 1}.9, min(aNor.x, min(aNor.y, aNor.z)))); alpha = .4 + .6 * aSeed.y; size = uHow.y * (.7 + .5 * aSeed.y);
    }
    // by day they are red sparks on an ink body, a few pale ones in what is let in, and ink where they come loose
    else {
      col = mix(mix(vec3(1., .36, .36), vec3(1., .9, .88), clamp(uOnRed + .25 * edge + gleam + twinkle, 0., 1.)), mix(vec3(1., .84, .82), vec3(.96, .3, .31), uOnRed), inlay); col = mix(col, uTint, loose);
      alpha = mix(alpha * 1.25, .85 * step(.8, aSeed.y), inlay); size *= 1.3;
    }
    alpha = max(min(alpha, 1.) * mix(1., sin(3.14 * life), loose) * seen, twinkle);
  }
  if (uBorn < 1.) { // the dots leave the head one after the other, in a few strands that rise, part and close again
    float go = clamp(uBorn * 1.8 - .8 * aSeed.z, 0., 1.), e = go * go * (3. - 2. * go), mid = sin(3.1416 * e), a = aSeed.x * 6.2832, strand = floor(aSeed.w * 5.) - 2.;
    vec2 way = px - uBrain, side = vec2(-way.y, way.x) * sign(way.x + .01), from = uBrain + vec2(cos(a) * 1.3, sin(a)) * 26. * sqrt(aSeed.y);
    px = mix(from, px, e) + mid * (side * (-.07 + .028 * strand + .02 * sin(e * 8. + strand * 2. - t * 2.)) + vec2(cos(a), sin(a)) * 9. * aSeed.y);
    alpha *= smoothstep(0., .12, go); alpha = min(alpha * (1. + .6 * mid), 1.); size *= 1. + .8 * mid;
  }
  float seen_ = uDust;
  float any = aSeed.w * 6.2832 * 7.; vec2 stray = vec2(cos(any), sin(any)) * sqrt(fract(aSeed.x * 13. + aSeed.y * 7.)); // somewhere in a round cloud
  if (dot(uTrail, uTrail) > 1.) { // a loose cloud that is left behind, wider and thinner the further back
    float lag = aSeed.z * aSeed.z * (.35 + .65 * aSeed.y); px += uTrail * lag + stray * length(uTrail) * .3 * lag; alpha *= 1. - .75 * lag; size *= 1. + .4 * lag;
  }
  if (uSpray > 0. && aSeed.w > .86) { // as he lands some dots burst off him all round, float a little and fade
    float o = 1. - uSpray * uSpray * uSpray; vec2 off = px - uAt;
    px += (normalize(off + stray * uWide * .5 + .01) * (.12 + .6 * aSeed.y) + stray * .22) * uWide * o + vec2(0., (.3 * o - .22) * o * uWide);
    alpha = pow(uSpray, 1.5) * (.35 + .65 * aSeed.x) * smoothstep(0., .15, o); seen_ = 1.; size *= 1.15;
  }
  if (uGone > 0.) { px += vec2((aSeed.x - .5) * .9, (.15 + 1.7 * aSeed.y) * uLift) * uWide * uGone * uGone; alpha *= 1. - uGone; }
  show(px, size, vec4(col, alpha * max(seen_, loose * step(2.5, uGrain)))); gl_Position.z = -v.z * .3 - .012;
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

/** The photo: a picture that stands on the page, fading out at its foot. */
const VS_PHOTO = `#version 300 es
uniform vec2 uView; uniform vec4 uBox; out vec2 vAt;
void main(){
  vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 px = uBox.xy + vAt * uBox.zw;
  gl_Position = vec4(px.x / uView.x * 2. - 1., 1. - px.y / uView.y * 2., 0., 1.);
}`;
const FS_PHOTO = `#version 300 es
precision highp float;
in vec2 vAt; out vec4 o; uniform sampler2D uPic; uniform float uThere; uniform vec4 uShade; // under the grains: a colour, and how much of the photo it hides
void main(){ vec4 c = texture(uPic, vAt); c.rgb = mix(c.rgb, uShade.rgb * c.a, uShade.a); o = c * uThere * (1. - smoothstep(.72, .98, vAt.y)); }`;

/** Somebody who stands among his pieces: those further back than the page pass behind them, the others in front. */
export interface Photo { src: string; /** Which wall it hangs on, see papers.ts. None: the wall is clear. */ paper: number | null; /** What the big word is printed in, from one colour to the other. */ word: string[]; /** Everybody is made of grains, of light or of ink. */ grains: Grains | null; where(): Box | null; /** What is on their mind. */ thoughts(): Thought[]; /** The windows in the course cards. */ windows(): Pane[] }

type RGB = [number, number, number];
interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
/** One of him: his dots, where they are going, and his colours, which run into the next ones. */
interface Swarm {
  now: Float32Array; speed: Float32Array; to: Float32Array; count: number; age: number;
  /** Where he was on the screen, and what falls behind him. */ at: [number, number] | null; trail: [number, number];
  cast: Cast; flavour: FlavourName; tint: RGB; dark: RGB; fade: number; /** Whether the card he stands on has turned red. */ onRed: number; /** How far he is on a card at all: there his drawing has no grain. */ onCard: number;
  /** Among the pieces round a photo: the skin that is coming apart, and how much of it there was. */
  was: { cast: Cast; from: number } | null;
  vao: WebGLVertexArrayObject; buffer: WebGLBuffer;
}

/** Among his pieces everything is black and white, like the photo itself. */
const GRAIN_NO = { none: 0, night: 1, day: 2 }; // `uGrain` in the shaders
const MONO = { jelly: '#77777c', ink: '#08080a' };

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const soft = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How much of a new skin has closed, so many seconds after a change. */
const closed = (age: number) => soft(0.12, 0.85, age);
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
  private clouds = new Map<Cast, Promise<void>>(); private spread = new Map<Cast, Float32Array>(); private skins = new Map<Cast, Skin>();
  private swarms = new Map<Body, Swarm>(); private spare: Swarm[] = [];
  private solid!: Program; private satin!: Satin; private glass!: Clouds; private windows!: Windows; private panes: Pane[] = []; private frame!: Program; private grains: Portrait | null = null; private make!: (vs: string, fs?: string) => Program; private said = ''; private print: WebGLTexture | null = null; private image: HTMLImageElement | null = null; private there = 0; private paper: HTMLCanvasElement | null = null;
  /** By day the icons are drawings. */
  private flat!: Program; private easel!: Pictures; private pictures = new Map<Cast, Picture>();
  private words = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
  private before = 0; private time = 0; private dpr = 1; private pointer = { x: -999, y: -999, there: 0, to: 0 };
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches; private off = new AbortController();

  constructor(under: HTMLCanvasElement, private photo?: Photo) {
    super(under, photo?.paper === null);
    const c = this.top; c.className = under.className; c.style.pointerEvents = 'none'; c.ariaHidden = 'true'; this.canvas.after(c);
    this.gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: !!photo });
    if (this.gl) this.build(this.gl);
    if (photo) { this.printed = 1; this.fixed = true; const img = new Image(); img.src = photo.src; img.decode().then(() => { this.image = img; if (this.gl) this.hang(this.gl); }, () => {}); }
    const { signal } = this.off;
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.swarms.clear(); this.spare = []; }, { signal });
    c.addEventListener('webglcontextrestored', () => { if (this.gl) this.build(this.gl); }, { signal });
    // the dots make way for the mouse; a finger is for pulling
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !this.still) Object.assign(this.pointer, { x: e.clientX, y: e.clientY, to: e.buttons ? 0 : 1 }); }, { signal, passive: true });
    addEventListener('pointerdown', (e) => this.grains?.ripple(e.clientX, e.clientY), { signal, passive: true });
    document.documentElement.addEventListener('pointerleave', () => { this.pointer.to = 0; }, { signal });
  }
  /** This browser can draw them. */
  get able() { return !!this.gl; }
  destroy() { super.destroy(); this.off.abort(); this.top.remove(); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; }
  resize(w: number, h: number, k: number) {
    super.resize(w, h, k); if (this.photo && this.photo.paper !== null) this.paper = paper(this.photo.paper, this.canvas.width, this.canvas.height, k);
    // dots are cheap: they are drawn finer than the wall
    const own = devicePixelRatio || 1; this.dpr = (k / Math.min(own, 1.5)) * Math.min(own, 2);
    this.top.width = Math.round(w * this.dpr); this.top.height = Math.round(h * this.dpr);
  }

  private build(gl: WebGL2RenderingContext) {
    const make = this.make = (vs: string, fs = FS): Program => {
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
      gl.linkProgram(p);
      const u: Program['u'] = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    this.skin = make(VS_SKIN); this.mist = make(VS_MIST); if (this.photo) { this.frame = make(VS_PHOTO, FS_PHOTO); this.solid = make(Satin.VS, Satin.FS); this.satin = new Satin(gl); this.flat = make(VS_PICTURE, FS_PICTURE); this.easel = new Pictures(gl); const night = this.photo.grains === 'night'; this.glass = new Clouds(gl, make, night); this.windows = new Windows(gl, make, night); this.hang(gl); }
    this.seeds = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.seeds); gl.bufferData(gl.ARRAY_BUFFER, this.seed, gl.STATIC_DRAW);
    this.loose = gl.createVertexArray()!; gl.bindVertexArray(this.loose); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** Give the photo to the graphics card, once both are there. */
  private hang(gl: WebGL2RenderingContext) {
    if (!this.image || gl.isContextLost()) return;
    if (this.photo?.grains) this.grains = new Portrait(gl, this.make, this.image, this.photo.grains === 'day');
    this.print = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.print);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.image); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  }

  // ------------------------------------------------------------ shapes

  async cast(mold: Mold): Promise<Cast> {
    if (this.photo) return this.solidCast(mold);
    const c = await castHere(mold); let p = this.clouds.get(c);
    if (!p) this.clouds.set(c, (p = (c.vol ? scatter(c) : castHere(FIGURE).then(scatter)).then((dots) => void this.spread.set(c, dots))));
    await p; return c;
  }
  /** Round a photo everything is a solid thing, with a skin. */
  private async solidCast(mold: Mold): Promise<Cast> {
    const icon = objectFor(mold), drawn = this.photo!.grains === 'day' && drawingFor(mold), c = mold.parts || mold.glyph ? await castHere(icon.mold) : ROUND; let p = this.clouds.get(c);
    if (!p && drawn) this.clouds.set(c, (p = picture(drawn, MOST).then((made) => { this.pictures.set(c, made); this.spread.set(c, made.dots); })));
    if (!p) this.clouds.set(c, (p = skinOf(c.vol ? icon : objectFor({}), MOST).then((skin) => { this.skins.set(c, skin); this.spread.set(c, this.photo!.grains ? grainsOf(skin, MOST) : skin.dots); })));
    await p; return c;
  }
  async ready(mold: Mold) { await this.cast(mold); }

  // ------------------------------------------------------------ the dots

  private dye(f: FlavourName) { const look = this.photo?.grains && GRAIN_LOOKS[this.photo.grains]; return look ? { jelly: look.skin, ink: look.dark } : this.photo ? MONO : FLAVOURS[f]; }

  private hatch(gl: WebGL2RenderingContext, b: Body, to: Float32Array): Swarm {
    const f = this.dye(b.flavour), fresh = { to, at: null, trail: [0, 0] as [number, number], count: 0, age: SETTLED, cast: b.to, flavour: b.flavour, tint: rgb(f.jelly), dark: rgb(f.ink), fade: +!b.to.vol, onRed: 0, onCard: 0, was: null }, used = this.spare.pop();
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
    s.was = { cast: s.cast, from: closed(s.age) }; s.age = 0;
  }

  /** Bring one of him up to date: what he is, how many dots that takes, and where they have got to. */
  private keep(gl: WebGL2RenderingContext, b: Body, wide: number, dt: number): Swarm | null {
    const to = this.spread.get(b.to) ?? this.spread.get(ROUND); if (!to) return null;
    let s = this.swarms.get(b); if (!s) this.swarms.set(b, (s = this.hatch(gl, b, to)));
    s.flavour = b.flavour; const f = this.dye(b.flavour), run = this.still ? 1 : 1 - Math.exp(-dt * 6);
    for (const [c, hex] of [[s.tint, f.jelly], [s.dark, f.ink]] as const) rgb(hex).forEach((v, i) => { c[i] += (v - c[i]) * run; }); s.fade += (+!b.to.vol - s.fade) * run;
    const had = s.count; let moved = false;
    if (s.to !== to) { s.to = to; if (this.still || wide < 2 || b.born < 0.05) { s.count = 0; s.was = null; s.age = SETTLED; } else this.scare(s); }
    s.cast = b.to;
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

    // a new word sends a ring of light out over the student
    const word = s.wall.worlds[1].word?.text ?? '', bust = this.grains && this.photo?.where();
    if (bust && word !== this.said) { this.said = word; this.grains!.ripple(bust.x + bust.w * 0.5, bust.y + bust.h * 0.4); }
    this.panes = this.photo?.windows() ?? []; if (this.photo) this.windows.draw(this.panes, this.w, this.h, this.time, this.still ? 1 : dt);
    const core = s.bodies[0];
    for (const n of s.strands) this.trail(s, n.from, n.to, n.ra, n.rb, rgb(this.dye(n.flavour).ink));
    for (const b of s.bodies.slice(1)) if (b.goo > 0.02) this.trail(s, core.at, b.at, core.scale * 0.4, b.scale * 0.5, rgb(this.dye(b.flavour).ink));
    const all = [...s.bodies].sort((a, c) => a.at[2] - c.at[2]), near = all.findIndex((b) => b.at[2] >= 0), back = near < 0 ? all.length : near;
    for (const b of all.slice(0, back)) this.figure(gl, b, s, dt);
    this.portrait(gl, dt); if (this.photo) this.glass.draw(this.photo.thoughts(), this.w, this.h, this.time);
    for (const b of all.slice(back)) this.figure(gl, b, s, dt);
  }

  /** Behind the photo the wall is always the same, whoever is in front, and so is what falls on it. */
  protected ground(css: string) { if (this.paper) this.g.drawImage(this.paper, 0, 0, this.w, this.h); else if (this.photo) this.g.clearRect(0, 0, this.w, this.h); else super.ground(css); }
  /** The word is red running into a lighter one. */
  protected lettering(pic: HTMLCanvasElement) {
    if (!this.photo) return pic;
    let red = this.words.get(pic); if (red) return red;
    red = document.createElement('canvas'); red.width = pic.width; red.height = pic.height; const g = red.getContext('2d')!;
    g.drawImage(pic, 0, 0); g.globalCompositeOperation = 'source-in'; const tone = g.createLinearGradient(0, 0, red.width, red.height); this.photo.word.forEach((c, i) => tone.addColorStop(i, c)); g.fillStyle = tone; g.fillRect(0, 0, red.width, red.height);
    this.words.set(pic, red); return red;
  }
  protected shade(f: FlavourName) { return this.photo ? super.shade('strawberry', this.photo.grains ? PASTEL : '#1c0c0e') : super.shade(f); }

  private portrait(gl: WebGL2RenderingContext, dt: number) {
    const box = this.print && this.photo?.where(); if (!box) return;
    this.there = this.still ? 1 : Math.min(1, this.there + dt * (this.photo!.grains === 'day' ? 0.5 : 1.8)); if (box.y + box.h < 0 || box.y > this.h) return;
    const { p, u } = this.frame; gl.useProgram(p); gl.bindVertexArray(null); gl.bindTexture(gl.TEXTURE_2D, this.print);
    gl.uniform2f(u.uView, this.w, this.h); gl.uniform4f(u.uBox, box.x, box.y, box.w, box.h); gl.uniform1f(u.uThere, this.there); const { grains } = this.photo!; gl.uniform4f(u.uShade, ...rgb(grains ? GRAIN_LOOKS[grains].under : '#000000'), grains ? GRAIN_LOOKS[grains].hides : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.grains?.draw(box, this.w, this.h, this.dpr, this.time, dt, this.still, this.pointer);
  }

  private use(gl: WebGL2RenderingContext, { p, u }: Program) {
    gl.useProgram(p); gl.uniform2f(u.uView, this.w, this.h); gl.uniform1f(u.uDpr, this.dpr); gl.uniform3f(u.uPtr, this.pointer.x, this.pointer.y, this.pointer.there); return u;
  }

  private figure(gl: WebGL2RenderingContext, b: Body, s: Scene, dt: number) {
    const [x, y, u] = s.see(b.at), wide = b.scale * u; if (wide < 1 || b.born <= 0) return;
    if (b.id === 'drop') return this.trail(s, b.at, b.at, b.scale, b.scale, rgb(this.dye(b.flavour).ink)); // on its way to become the navigation
    const one = this.keep(gl, b, wide, dt); if (!one) return;
    const card = this.panes.find(({ box: c, there }) => there > 0.5 && x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h), turns = (speed: number) => (this.still ? 1 : 1 - Math.exp(-dt * speed));
    one.onRed += (+!!card?.lit - one.onRed) * turns(6); one.onCard += (+!!card - one.onCard) * turns(4);
    const falls = this.photo?.grains === 'day' && b.path && one.at && !this.still, ease = 1 - Math.exp(-dt * (falls ? 14 : 7));
    [x, y].forEach((v, i) => { const to = falls ? clamp((one.at![i] - v) / Math.max(dt, 0.004) * 0.13, -260, 260) : 0; one.trail[i] += (to - one.trail[i]) * ease; }); one.at = [x, y];
    const grown = 1 + ((this.photo ? WHOLE : this.w < 760 ? GROWN_PHONE : GROWN) - 1) * one.fade;
    // what one step along each axis is on the screen, from where he is
    const axis = (i: number) => { const p: V3 = [...b.at]; p[i] += b.scale * grown; const q = s.see(p); return [q[0] - x, q[1] - y] as const; };
    const q = b.q, part = (from: number) => new Float32Array([0, 6, 12].flatMap((r) => [q[r + from], q[r + from + 1], q[r + from + 2]]));
    // by day he is flat: always seen from the front, only leaning to the side a little, and with no depth
    const flat = this.photo?.grains === 'day', lean = Math.asin(Math.max(-1, Math.min(1, b.rot[3]))) * 0.6, turn = flat ? [Math.cos(lean), -Math.sin(lean), 0, Math.sin(lean), Math.cos(lean), 0, 0, 0, 1] : b.rot;
    const pose = (program: Program) => {
      const at = this.use(gl, program);
      gl.uniformMatrix3fv(at.uTurn, true, turn); gl.uniformMatrix3fv(at.uStretch, true, b.m); gl.uniform3fv(at.uSq, part(0)); gl.uniform3fv(at.uMix, part(3));
      gl.uniform1f(at.uOnRed, one.onRed); gl.uniform1f(at.uClean, one.onCard); gl.uniform2f(at.uAt, x, y + (grown - 1) * CROWN * wide); gl.uniform2f(at.uX, ...axis(0)); gl.uniform2f(at.uY, ...axis(1)); gl.uniform2f(at.uZ, ...(flat ? [0, 0] as const : axis(2)));
      return at;
    };
    const grains = this.photo?.grains, drawn = this.pictures.has(one.cast); if (this.photo) this.whole(b, one, wide, pose);
    const long = Math.hypot(...one.trail), dust = this.photo && (!grains || drawn) ? Math.max(1 - Math.min(soft(0.8, 1.7, one.age), soft(0.86, 1, b.born)), clamp(long / 50), clamp(b.gone * 9)) : 1; if (dust <= 0 && !drawn) return gl.disable(gl.DEPTH_TEST); // once the skin has closed it is clean
    const at = pose(this.skin);
    gl.uniform3fv(at.uTint, one.tint); gl.uniform3fv(at.uInk, one.dark); gl.uniform1f(at.uGrain, drawn ? 3 : GRAIN_NO[grains ?? 'none']); gl.uniform1f(at.uFade, this.photo ? 0 : one.fade);
    gl.uniform4f(at.uHow, this.time, clamp(wide / 95, 1.2, 2.5), clamp(b.round), clamp(b.glow));
    gl.uniform1f(at.uDust, dust); gl.uniform2f(at.uTrail, ...one.trail); gl.uniform1f(at.uSpray, b.spray); gl.uniform1f(at.uGone, b.gone); gl.uniform1f(at.uLift, b.lift); gl.uniform1f(at.uWide, wide * grown); gl.uniform1f(at.uBorn, b.born); gl.uniform2f(at.uBrain, ...b.brain);
    gl.bindVertexArray(one.vao);
    if (this.photo) { gl.uniform1f(at.uSoft, 0); gl.drawArrays(gl.POINTS, 0, one.count); gl.disable(gl.DEPTH_TEST); return; }
    // a dark body first, so the word behind him does not read through the dots
    const puffs = Math.min(one.count, 26000); // the fewer there are, the larger, so that they always close
    gl.uniform1f(at.uSoft, wide * grown * 0.13 * Math.min(Math.sqrt(26000 / puffs), 1.5)); gl.drawArrays(gl.POINTS, 0, puffs);
    gl.uniform1f(at.uSoft, 0); gl.drawArrays(gl.POINTS, 0, one.count);
  }

  /** His solid skin, and what is left of the one before it. */
  private whole(b: Body, one: Swarm, wide: number, pose: (program: Program) => Program['u']) {
    const gl = this.gl!; gl.clear(gl.DEPTH_BUFFER_BIT);
    const show = (cast: Cast, shown: number) => {
      const drawn = this.pictures.get(cast), at = pose(drawn ? this.flat : this.solid); gl.uniform1f(at.uGathered, clamp(b.round));
      // the number of grains goes in steps, so that they lie still while he grows
      if (drawn) { gl.disable(gl.DEPTH_TEST); if (shown > 0) { gl.uniform3f(at.uHow, this.time, shown, 2 ** Math.round(Math.log2(Math.max(wide, 20) * 2))); this.easel.draw(drawn, at); } return; }
      gl.enable(gl.DEPTH_TEST); gl.uniform1f(at.uGrain, GRAIN_NO[this.photo?.grains ?? 'none']);
      const skin = this.skins.get(cast) ?? this.skins.get(ROUND); if (!skin || shown <= 0) return;
      gl.uniform3f(at.uHow, this.time, shown, clamp(b.glow)); this.satin.draw(skin);
    };
    if (one.was) { show(one.was.cast, one.was.from * (1 - soft(0, 0.45, one.age))); if (one.age > 0.45) one.was = null; }
    show(one.cast, Math.min(closed(one.age), soft(0.66, 1, b.born), 1 - soft(0, 0.6, b.gone)));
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
