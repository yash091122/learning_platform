// Draws him as one of the furry mascots (public/mascots). The springs, the pulling, the splitting and the joining are the
// engine's, the same as for jelly; this turns them into fur. The wall and its word are painted by Flat on the canvas below,
// and the mascots by WebGL on a clear one above it. All mascots were lined up with each other, so one can grow into the next.
import { ROUND, type Cast } from './bake';
import type { Body, Mood } from './body';
import { Flat, type Scene } from './flat';
import type { FlavourName } from './flavours';
import type { Mold, V3 } from './molds';

/** Who comes in which colour. */
const WHO: Record<FlavourName, string> = {
  strawberry: 'halo', orange: 'beret', lemon: 'monocle', lime: 'graduate', blueberry: 'stack', grape: 'clouds', cola: 'beret', mint: 'scholar', ice: 'stack',
};
/** Half the width of a picture, next to him; and how far past it hair can blow. */
const HALF = 1.42, ROOM = 1.16;

/**
 * His face in every mood: upper lids (near eye, far eye), lower lids (near, far), where the lids meet (-1 the top of the eye,
 * 1 the bottom: low is a blink, high a laugh), how wide his eyes are, smile, how open his mouth is and how broad, blush, tilt of the head.
 */
const FACES: Record<Mood, number[]> = {
  calm: [0, 0, 0, 0, .5, 0, .8, 0, 1, .2, 0],
  happy: [0, 0, .36, .36, .1, 0, 1, 0, 1.3, .7, -.03],
  joy: [1, 1, 1, 1, -.6, 0, 1, .85, 1.35, 1, -.05],
  wink: [1, 0, 1, .15, -.6, .1, 1, .5, 1.25, .8, -.09],
  wow: [0, 0, 0, 0, .5, 1, 0, 1, .85, .1, 0],
  whee: [0, 0, .2, .2, .2, .35, 1, 1, 1.35, .7, 0],
  sleepy: [.42, .42, .08, .08, .5, 0, .7, 0, .8, .25, .06],
  curious: [0, .3, 0, .12, .5, .5, .5, 0, .85, .15, .1],
  love: [0, 0, .12, .12, .3, .65, 1, 0, 1.2, 1, .06],
};

const VS = `#version 300 es
in vec2 aP; uniform vec4 uBox; uniform vec2 uView; out vec2 vPx;
void main(){ vPx = uBox.xy + aP * uBox.zw; gl_Position = vec4(vPx.x / uView.x * 2. - 1., 1. - vPx.y / uView.y * 2., 0., 1.); }`;

const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;

const FS_BODY = `#version 300 es
precision highp float;
in vec2 vPx; out vec4 o;
uniform sampler2D uWas, uNow; uniform vec3 uAt; uniform vec4 uM; uniform vec3 uQx, uQy; uniform vec4 uTurn; // cos, sin, wide, whirl
uniform vec3 uFace; // look x, look y, glow
uniform vec4 uLids; // upper near, upper far, lower near, lower far
uniform vec2 uEyes; // where the lids meet, how wide
uniform vec4 uMouth; // smile, open, broad, blush
uniform vec2 uGlass; // a monocle on the old one, on the new one
uniform vec4 uMix;  // how far into the new one, how much of him shows, rolled up, time
uniform vec2 uSway;
${NOISE}
float grown; // how far one coat has grown in over the other, here
vec4 coat(vec2 uv){ return mix(texture(uWas, uv), texture(uNow, uv), grown); }
/** He looks about, and his eyes grow: the eye moves, the fur round it gives way. */
void gaze(inout vec2 uv, vec2 c, vec2 r){
  float hold = 1. - smoothstep(.5, 1.5, length((uv - c) / r));
  uv -= vec2(uFace.x, -uFace.y) * vec2(.2, .13) * r * hold;
  uv = c + (uv - c) * (1. - .13 * uEyes.y * hold);
}
/** Two lids of fur slide over an eye that stays where it is. The eye is an oval, leaning by k and sagging at its corners; side says which end is away from his nose. */
void lids(inout vec4 c, vec2 uv, vec2 at, vec2 r, float k, float sag, float side, float upper, float lower, vec2 glass){
  float u = (uv.x - at.x) / r.x; if (abs(u) >= 1.3 || upper + lower < .01) return;
  float mid = at.y + k * (uv.x - at.x) + sag * u * u, h = r.y * sqrt(max(1. - u * u, 0.)), top = mid - h, low = mid + h, y = uv.y, lens = max(glass.x * (1. - grown), glass.y * grown);
  // half shut, a lid hangs lower on the outside: the other way round he would look cross
  float up = clamp(upper + side * clamp(u, -1., 1.) * upper * (1. - upper), 0., 1.);
  float hi = top + up * h * (1. + uEyes.x), lo = low - lower * h * (1. - uEyes.x);
  float rim = smoothstep(.95, .99, length((uv - vec2(.38, .409)) / vec2(.065, .075)));
  // the fur of the lids runs into the fur around the eye without a seam
  float inside = 1. - smoothstep(1., 1.25, length(vec2(u, (y - mid) / r.y)));
  inside *= 1. - lens * rim;
  // the lid throws a shadow on the eye
  c.rgb *= 1. - .5 * inside * smoothstep(0., .2, upper) * smoothstep(hi - .002, hi + .002, y) * (1. - smoothstep(.75, .95, length(vec2(u, (y - mid) / r.y)))) * exp(-max(y - hi, 0.) / .01);
  // the upper lid brings the fur of his brow down with it, the lower one is of the same light fur; under a monocle the brow is above the rim
  float in_ = uv.x + (side < 0. ? .024 : 0.); // the far eye is at the very edge of him: take its fur from further in
  float crown = side < 0. ? at.y - r.y * 1.05 : mid - r.y * sqrt(1. - u * u * .5);
  vec2 from = vec2(in_, crown - .006 - max(hi - y, 0.) * .7), rise = vec2(in_, crown - .006 - max(low - y, 0.) * .6), was = vec2(0., .1 * glass.x), now = vec2(0., .1 * glass.y);
  vec4 brow = mix(texture(uWas, from - was), texture(uNow, from - now), grown), cheek = mix(texture(uWas, rise - was), texture(uNow, rise - now), grown);
  // his brow is paler than his cheeks: the lids take the tone of the fur beside them
  vec2 above = vec2(in_ - uv.x + at.x, at.y - r.y * 1.35), below = vec2(at.x, at.y + r.y * 1.3);
  vec3 pale = mix(textureLod(uWas, above - was, 5.).rgb, textureLod(uNow, above - now, 5.).rgb, grown), tone = mix(textureLod(uWas, below, 5.).rgb, textureLod(uNow, below, 5.).rgb, grown);
  vec3 match = mix(vec3(1.), clamp(tone / max(pale, .05), .6, 1.15), .6);
  brow.rgb *= match; cheek.rgb *= match;
  // barely raised, the lower lid is still the fur right under the eye
  cheek = mix(coat(vec2(uv.x, low + .003 + max(y - lo, 0.) * .5 + .03 * lens)), cheek, smoothstep(.35, .8, lower));
  // the eye is a ball under there: lighter in the middle, darker towards the edge of the lid
  float ball = (y - at.y - k * (uv.x - at.x)) / r.y;
  brow.rgb *= 1.06 - .22 * smoothstep(-.5, .9, ball) - .1 * u * u; cheek.rgb *= .92 + .08 * smoothstep(-.6, .3, ball) - .06 * u * u;
  brow *= c.a / max(brow.a, .3); cheek *= c.a / max(cheek.a, .3);
  c = mix(c, cheek, smoothstep(lo - .002, lo + .002, y) * inside * smoothstep(.02, .14, lower));
  c = mix(c, brow, (1. - smoothstep(hi - .002, hi + .002, y)) * inside * smoothstep(.03, .16, upper));
  // the lashes: a soft dark line along the edge, thin at the corners
  float arc = max(1. - u * u, 0.), near = abs(y - hi - .0008), show = smoothstep(0., .25, arc) * smoothstep(.02, .25, upper) * (1. - lens * rim);
  float line = 1. - smoothstep(.0008 + .0014 * arc, .0026 + .0024 * arc, near);
  c.rgb *= 1. - show * max(.84 * line, .26 * exp(-near / .007));
}
/** His mouth turns up at the corners; open, it is dark with a tongue in it. */
const vec2 LIPS = vec2(.2755, .4965);
void smile(inout vec2 uv){
  vec2 d = uv - LIPS; float hold = 1. - smoothstep(.6, 1.6, length(d / vec2(.03, .022))), u = min(abs(d.x) / (.0145 * uMouth.z), 1.4);
  d.x /= mix(1., uMouth.z, hold); d.y -= uMouth.x * .0135 * (1. - u * u) * hold;
  uv = LIPS + d;
}
void tongue(inout vec4 c, vec2 uv){
  float wide = .0135 * uMouth.z, u = (uv.x - LIPS.x) / wide; if (uMouth.y < .03 || abs(u) >= 1.) return;
  float arc = sqrt(1. - u * u), top = LIPS.y + mix(-.009 * arc, .0045 * (1. - u * u) + .001, uMouth.x), low = LIPS.y + mix(.013, .024, uMouth.x) * arc * uMouth.y + .002 * uMouth.x;
  float in_ = smoothstep(top - .001, top + .0015, uv.y) * (1. - smoothstep(low - .0015, low + .001, uv.y));
  float pink = 1. - smoothstep(.75, 1., length((uv - vec2(LIPS.x, LIPS.y + .024 * uMouth.y)) / vec2(wide * .68, .0085)));
  c.rgb = mix(c.rgb, mix(vec3(.2, .05, .07), vec3(.93, .45, .47), pink * uMouth.x) * c.a, in_);
}
void main(){
  vec2 p = vec2(vPx.x - uAt.x, uAt.y - vPx.y) / uAt.z;
  mat2 undo = mat2(uM.x, uM.y, uM.z, uM.w);
  vec2 r = undo * p, l = clamp(r, -1.3, 1.3);
  vec3 bend = vec3(l.x * l.x, l.y * l.y, l.x * l.y);
  r -= undo * vec2(dot(uQx, bend), dot(uQy, bend));
  r = vec2(uTurn.x * r.x + uTurn.y * r.y, -uTurn.y * r.x + uTurn.x * r.y);
  r.x /= uTurn.z;
  // how loose the hair is here: the face and whatever he wears stay put, the ends fly
  vec2 at = .5 + vec2(r.x, -r.y) / ${(2 * HALF).toFixed(2)};
  float loose = smoothstep(.5, .98, at.x) + .22 * smoothstep(.55, .85, at.y) * smoothstep(.2, .4, at.x);
  float a = -uTurn.w * (.25 + loose), ca = cos(a), sa = sin(a); r = mat2(ca, sa, -sa, ca) * r;
  r *= 1. + uMix.z * (.12 + .4 * loose);
  vec2 uv = .5 + vec2(r.x, -r.y) / ${(2 * HALF).toFixed(2)};
  float t = uMix.w;
  uv += loose * (vec2(.007, .013) * vec2(sin(t * 1.3 + uv.x * 8. + uv.y * 5.), sin(t * 1.9 + uv.x * 11. - uv.y * 6.)) + vec2(.002, .004) * sin(t * 4.3 + uv.yx * 34.) + uSway);
  gaze(uv, vec2(.383, .415), vec2(.066, .060)); gaze(uv, vec2(.229, .429), vec2(.028, .052));
  vec2 face = uv; smile(uv);
  if (min(uv.x, uv.y) < 0. || max(uv.x, uv.y) > 1.) discard;
  // one coat grows in over the other strand by strand, not all at once
  float strand = .65 * noise(vec2(uv.x * 9. + uv.y * 5., uv.y * 80. - uv.x * 34.)) + .35 * noise(uv * 7.);
  grown = smoothstep(strand - .14, strand + .14, uMix.x * 1.3 - .15);
  vec4 c = coat(uv);
  float blush = exp(-dot((face - vec2(.345, .512)) / vec2(.034, .018), (face - vec2(.345, .512)) / vec2(.034, .018))) + exp(-dot((face - vec2(.212, .506)) / vec2(.018, .015), (face - vec2(.212, .506)) / vec2(.018, .015)));
  c.rgb = mix(c.rgb, vec3(1., .47, .5) * (dot(c.rgb, vec3(.3, .5, .2)) * .75 + .3 * c.a), .5 * uMouth.w * blush);
  tongue(c, face);
  lids(c, face, vec2(.3835, .4155), vec2(.077, .066), -.32, 0., 1.2, uLids.x, uLids.z, uGlass);
  lids(c, face, vec2(.2295, .4285), vec2(.0325, .061), 0., .01, -.5, uLids.y, uLids.w, vec2(0.));
  c *= smoothstep(strand - .2, strand + .2, uMix.y * 1.42 - .21);
  c.rgb = min(c.rgb * (1.07 + uFace.z), c.a);
  o = c;
}`;

/** A tuft of fur between two points; a ball of it when they are the same. */
const FS_TUFT = `#version 300 es
precision highp float;
in vec2 vPx; out vec4 o;
uniform sampler2D uNow; uniform vec4 uEnds; uniform vec4 uTuft; // thick here, thick there, seed, how much shows
${NOISE}
void main(){
  vec2 a = uEnds.xy, d = uEnds.zw - a, q = vPx - a; float len2 = dot(d, d), h = len2 > 1. ? clamp(dot(q, d) / len2, 0., 1.) : 0.;
  float r = mix(uTuft.x, uTuft.y, h) * (1. - .5 * sin(3.1416 * h) * step(1., len2));
  vec2 n = q - d * h; float far = length(n) / max(r, .5), turn = atan(n.y, n.x), along = h * sqrt(len2) / max(r, 1.);
  // hairs of different lengths, combed a little to one side
  float comb = turn * 5.7 + far * 1.1, hair = .5 * noise(vec2(comb * 3.5 + along * 9., uTuft.z)) + .5 * noise(vec2(comb * 9. + along * 24., uTuft.z + 7.));
  float edge = 1. - smoothstep(.5 + .12 * hair, .82 + .2 * hair, far);
  // stretched out it is no longer a solid tuft but a lock of single hairs, thinnest half way
  if (len2 > 1.) {
    float side = dot(n, vec2(-d.y, d.x)) / sqrt(len2) / max(r, 1.), apart = smoothstep(.6, 3., sqrt(len2) / max(uTuft.x, uTuft.y));
    float lock = noise(vec2(side * 7. + 1.2 * sin(h * 5. + side * 2.), h * 1.5 + uTuft.z)) * .55 + noise(vec2(side * 19. + sin(h * 7.), h * 2.5 + uTuft.z)) * .45;
    edge *= mix(1., smoothstep(.4, .62, lock) * .9, apart * (.55 + .45 * sin(3.1416 * h)));
    along = 0.;
  }
  vec2 uv = vec2(.36, .27) + vec2(n.x, n.y) / max(r, 1.) * .035 + vec2(0., .05) * sin(along);
  vec3 c = texture(uNow, uv).rgb * (1.04 - .16 * (n.y / max(r, 1.))) * (.9 + .16 * hair);
  o = vec4(c, 1.) * edge * uTuft.w;
}`;

interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
/** What colour somebody was, what he is turning into, how his hair trails behind him, and his face: every feature on a spring. */
interface Coat { was: FlavourName; now: FlavourName; t: number; x: number; y: number; vx: number; vy: number; lid: number; face: number[]; pace: number[] }
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const soft = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export class Fur extends Flat {
  readonly light = false;
  private top = document.createElement('canvas'); private gl: WebGL2RenderingContext | null;
  private coatOf!: Program; private tuftOf!: Program;
  private photos = new Map<string, Promise<void>>(); private pictures = new Map<string, HTMLImageElement>(); private skins = new Map<string, WebGLTexture>();
  private coats = new WeakMap<Body, Coat>(); private before = 0;

  constructor(under: HTMLCanvasElement) {
    super(under);
    const c = this.top; c.className = under.className; c.style.pointerEvents = 'none'; c.ariaHidden = 'true'; this.canvas.after(c);
    this.gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    // without a graphics card he is still himself, only his hair keeps still
    c.addEventListener('webglcontextlost', () => { this.gl = null; c.remove(); });
    if (this.gl) this.build(this.gl); else c.remove();
  }
  destroy() { super.destroy(); this.top.remove(); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; }
  resize(w: number, h: number, k: number) { super.resize(w, h, k); this.top.width = this.canvas.width; this.top.height = this.canvas.height; }

  private build(gl: WebGL2RenderingContext) {
    const make = (fs: string): Program => {
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
      gl.bindAttribLocation(p, 0, 'aP'); gl.linkProgram(p);
      const u: Program['u'] = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    this.coatOf = make(FS_BODY); this.tuftOf = make(FS_TUFT);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  }

  // ------------------------------------------------------------ pictures

  /** To the pointer they are all as round as he is. */
  async cast(mold: Mold): Promise<Cast> { return { ...ROUND, mold }; }
  async ready(_mold: Mold, flavour: FlavourName) { await this.fetch(WHO[flavour]); }

  private fetch(name: string) {
    let p = this.photos.get(name);
    if (!p) {
      const img = new Image(); img.src = `/mascots/${name}.webp`;
      p = img.decode().then(() => {
        this.pictures.set(name, img); const gl = this.gl; if (!gl) return;
        const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
        this.skins.set(name, t);
      }, () => { this.photos.delete(name); });
      this.photos.set(name, p);
    }
    return p;
  }

  // ------------------------------------------------------------ every frame

  draw(s: Scene) {
    const now = performance.now(), dt = Math.min(0.05, (now - this.before) / 1000); this.before = now;
    for (const b of s.bodies) this.groom(b, dt);
    super.draw({ ...s, strands: [], drops: [] });
    const gl = this.gl; if (!gl) return;
    gl.viewport(0, 0, this.top.width, this.top.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const core = s.bodies[0], coat = this.coats.get(core)!;
    // fur reaches across wherever two of them come apart or are about to join
    for (const n of s.strands) this.tuft(s, n.from, n.to, n.ra * 1.5, n.rb * 1.5, n.flavour, 3);
    for (const b of s.bodies.slice(1)) if (b.goo > 0.02) this.tuft(s, core.at, b.at, core.scale * 0.55, b.scale * 0.8, b.flavour, 5);
    const all = [...s.bodies.map((b) => ({ z: b.at[2], draw: () => this.mascot(b, core, s) })), ...s.drops.map((d, i) => ({ z: d.pos[2], draw: () => this.tuft(s, d.pos, d.pos, d.r * 1.5, d.r * 1.5, coat.now, i * 3.7) }))];
    for (const one of all.sort((a, b) => a.z - b.z)) one.draw();
  }

  /** Keep up with what he is turning into, and let his hair swing. */
  private groom(b: Body, dt: number) {
    let c = this.coats.get(b); if (!c) this.coats.set(b, (c = { was: b.flavour, now: b.flavour, t: 1, x: 0, y: 0, vx: 0, vy: 0, lid: 0, face: [...FACES.calm], pace: FACES.calm.map(() => 0) }));
    if (c.now !== b.flavour && c.t >= 1) {
      if (!this.pictures.has(WHO[b.flavour])) void this.fetch(WHO[b.flavour]); // he stays as he is until it is here
      else { c.was = c.now; c.now = b.flavour; c.t = b.fresh || WHO[c.was] === WHO[c.now] ? 1 : 0; }
    }
    c.t = Math.min(1, c.t + dt * 2);
    const tx = clamp(b.vel[0] * 0.022, -0.075, 0.075), ty = clamp(-b.vel[1] * 0.022, -0.075, 0.075);
    c.vx += ((tx - c.x) * 90 - c.vx * 7) * dt; c.vy += ((ty - c.y) * 90 - c.vy * 7) * dt; c.x += c.vx * dt; c.y += c.vy * dt;
    // a blink falls fast and opens slowly
    const shut = b.blink > 0.5 ? 1 : 0; c.lid += (shut - c.lid) * (1 - Math.exp(-dt * (shut ? 42 : 13)));
    const to = FACES[this.mood(b)];
    for (let i = 0; i < to.length; i++) { c.pace[i] += ((to[i] - c.face[i]) * 420 - c.pace[i] * 28) * dt; c.face[i] += c.pace[i] * dt; }
  }

  /** What is happening to him shows on his face before what he was thinking of. */
  private mood(b: Body): Mood {
    if (b.held || (b.pull && b.pull.grip > 0.2)) return 'wow';
    if (b.happy > 0.3) return 'joy';
    if (b.path) return 'whee';
    return b.mood === 'calm' && b.busy > 0.5 ? 'curious' : b.mood;
  }

  /** How much of a piece shows: it slips out of his fur, and sinks back into it. */
  private visible(b: Body, core: Body) {
    if (b === core || !b.path) return 1;
    return soft(0.2, 0.8, Math.hypot(b.at[0] - core.at[0], b.at[1] - core.at[1]) / Math.max(core.scale, 0.1));
  }

  private use({ p, u }: Program, x: number, y: number, w: number, h: number) {
    const gl = this.gl!; gl.useProgram(p); gl.uniform2f(u.uView, this.w, this.h); gl.uniform4f(u.uBox, x, y, w, h); return u;
  }
  private wear(unit: number, loc: WebGLUniformLocation | null, flavour: FlavourName) {
    const gl = this.gl!, t = this.skins.get(WHO[flavour]); if (!t) return false;
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); gl.activeTexture(gl.TEXTURE0); return true;
  }

  private mascot(b: Body, core: Body, s: Scene) {
    const gl = this.gl!, [x, y, u] = s.see(b.at), size = b.scale * u, c = this.coats.get(b)!; if (size < 1) return;
    if (b.open < 1) this.tuft(s, b.at, b.at, b.scale * 1.1, b.scale * 1.1, c.now, 1, 1 - soft(0.4, 1, b.open)); // before his eyes open he is a ball of fluff
    if (b.open <= 0.02) return;
    const reach = size * HALF * ROOM * (1 + 0.5 * Math.max(...b.a.map(Math.abs)) + 0.12), at = this.use(this.coatOf, x, y, reach, reach);
    if (!this.wear(1, at.uNow, c.now)) return;
    this.wear(2, at.uWas, c.was);
    // fur gives less than jelly does
    const m0 = 1 + (b.m[0] - 1) * 0.8, m1 = b.m[1] * 0.7, m3 = b.m[3] * 0.7, m4 = 1 + (b.m[4] - 1) * 0.8, det = Math.max(m0 * m4 - m1 * m3, 0.2), q = b.q, k = 0.6;
    gl.uniform3f(at.uAt, x, y, size); gl.uniform4f(at.uM, m4 / det, -m3 / det, -m1 / det, m0 / det);
    gl.uniform3f(at.uQx, q[0] * k, q[1] * k, q[3] * k); gl.uniform3f(at.uQy, q[6] * k, q[7] * k, q[9] * k);
    const whirl = Math.sin((b.twirl + b.spin) / 2) ** 2, f = c.face, roll = b.roll.x * 0.8 + f[10];
    gl.uniform4f(at.uTurn, Math.cos(roll), Math.sin(roll), (1 - 0.22 * whirl) * (1 - 0.1 * Math.abs(b.yaw.x + 0.24)), whirl * 0.9);
    const lid = (v: number) => Math.max(clamp(v), c.lid), closed = clamp(Math.max(f[0], f[1]));
    gl.uniform3f(at.uFace, b.look[0], b.look[1], b.glow);
    gl.uniform4f(at.uLids, lid(f[0]), lid(f[1]), lid(f[2]), lid(f[3])); gl.uniform2f(at.uEyes, f[4] + (0.5 - f[4]) * c.lid * (1 - closed), f[5]);
    gl.uniform4f(at.uMouth, f[6], clamp(f[7]), f[8], clamp(f[9])); gl.uniform2f(at.uGlass, WHO[c.was] === 'monocle' ? 1 : 0, WHO[c.now] === 'monocle' ? 1 : 0);
    gl.uniform4f(at.uMix, c.t, this.visible(b, core) * soft(0, 1, b.open), clamp(b.round), b.wave / 1.5 % 600);
    gl.uniform2f(at.uSway, c.x, c.y);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private tuft(s: Scene, from: V3, to: V3, ra: number, rb: number, flavour: FlavourName, seed: number, alpha = 1) {
    const gl = this.gl!, [x0, y0, u] = s.see(from), [x1, y1] = s.see(to), r = Math.max(ra, rb) * u * 1.15; if (r < 0.6 || alpha <= 0) return;
    const at = this.use(this.tuftOf, (x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2 + r, Math.abs(y1 - y0) / 2 + r);
    if (!this.wear(1, at.uNow, flavour)) return;
    gl.uniform4f(at.uEnds, x0, y0, x1, y1); gl.uniform4f(at.uTuft, ra * u, rb * u, seed, alpha); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** Only when there is no WebGL at all: his picture, stretched and leaning. */
  protected body(b: Body, s: Scene) {
    const img = !this.gl && this.pictures.get(WHO[this.coats.get(b)!.now]); if (!img) return;
    const { g, k } = this, [x, y, u] = s.see(b.at), z = b.scale * u * HALF * k; g.setTransform(b.m[0] * z, -b.m[3] * z, -b.m[1] * z, b.m[4] * z, x * k, y * k);
    g.globalAlpha = this.visible(b, s.bodies[0]) * clamp(b.open); g.drawImage(img, -1, -1, 2, 2); g.globalAlpha = 1; g.setTransform(k, 0, 0, k, 0, 0);
  }
}
