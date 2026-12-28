// The student of /landing-new-8 and -9, made of grains: of light by night, of ink by day. The photo tells where they lie: close together on edges and in the light, few in
// the dark. A height guessed from the photo gives every grain a way it faces, so the lamp in the visitor's hand really falls on the face.
import type { Skin } from './skin';
import type { Box } from './wall';

/** For each grain: place in the photo and height, which way it faces and how bright the photo is there, and four numbers of chance. */
const EACH = 10;
const GRAINS = 95_000, GRAINS_SMALL = 48_000, WIDE = 640, FINER = 1.4; // by day they are finer, and there are more of them

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aAt; layout(location=1) in vec3 aFace; layout(location=2) in vec4 aSeed;
uniform vec2 uView, uLean; uniform vec4 uBox, uWave; uniform vec3 uLamp; // the lamp: x, y, strength; the wave: from x, y, how far, strength
uniform float uDpr, uTime, uIn, uGone, uDay; out vec4 vCol; out float vSize;
void main(){
  float t = uTime, tall = uBox.w, a = aSeed.x * 6.2832; vec2 home = uBox.xy + aAt.xy * uBox.zw, px = home;
  // what is nearer moves further, so the head turns a little after the mouse
  px += uLean * vec2(1., -.6) * (aAt.z - .45) * tall * mix(.075, .012, uDay); // by day the photo shows under them, and they stay on it
  px += vec2(sin(t * .9 + a), cos(t * .7 + a * 2.)) * (.35 + .8 * aSeed.y * aSeed.y) * mix(1., .6, uDay);
  // a few come loose and rise like sparks
  float loose = step(.982, aSeed.w), life = fract(aSeed.x * 7. + t * (.05 + .07 * aSeed.y));
  px += loose * vec2(sin(life * 5. + a) * 14., -life * tall * .2);
  // they gather out of a slow whirl, from the shoulders up, and scatter again as the page moves on
  float in_ = smoothstep(0., 1., clamp(uIn * 2.1 - .55 * (1. - aAt.y) - .5 * aSeed.z, 0., 1.)), out_ = 1. - in_;
  float turn = a + out_ * 2.4; px += vec2(cos(turn), sin(turn) * .7) * out_ * out_ * tall * (.25 + .75 * aSeed.y);
  px += vec2(cos(a), sin(a) - .9) * uGone * uGone * tall * (.15 + .55 * aSeed.z);

  vec2 to = (uLamp.xy - home) / tall; float d2 = dot(to, to);
  vec3 n = normalize(vec3(aFace.xy, .75)); float falls = max(dot(n, normalize(vec3(to, .32))), 0.) / (1. + 5. * d2) * uLamp.z;
  float from = length(home - uWave.xy) / tall - uWave.z, wave = exp(-from * from * 500.) * uWave.w;
  px += normalize(home - uWave.xy + .01) * wave * 7.;
  float tone = aFace.z, spark = step(.985, aSeed.z), twinkle = spark * pow(.5 + .5 * sin(t * 2.2 + a * 9.), 6.);
  float light = tone * (.5 + 1.5 * falls) + .16 * falls + .8 * wave * (.3 + tone);
  float alpha = clamp((.1 + light) * (.35 + .9 * aSeed.y), 0., 1.) + twinkle * .8;
  alpha *= (1. - smoothstep(.7, .97, aAt.y)) * mix(1., sin(3.1416 * life), loose) * smoothstep(0., .25, in_) * (1. - uGone);
  vec3 col = mix(vec3(1., .33, .33), vec3(1., .95, .93), clamp(light * 1.5 - .08 + twinkle, 0., 1.));
  if (uDay > 0.) { // ink: tone is how dark the photo is there. The lamp thins the ink on the skin out and turns it red
    float warm = clamp(1.5 * falls + 1.2 * wave + twinkle, 0., 1.);
    alpha = clamp((.1 + 1.1 * tone) * (.45 + .8 * aSeed.y) * (1. - .3 * warm * (1. - tone)), 0., 1.) * (1. - smoothstep(.7, .97, aAt.y)) * mix(1., sin(3.1416 * life), loose) * smoothstep(0., .25, in_) * (1. - uGone);
    col = mix(vec3(.13, .035, .05), vec3(.95, .22, .24), warm * (1. - .45 * tone)); light = .1 * tone;
  }
  gl_Position = vec4(px.x / uView.x * 2. - 1., 1. - px.y / uView.y * 2., 0., 1.);
  gl_PointSize = vSize = max((mix(.75, .6, uDay) + mix(1.05, .6, uDay) * aSeed.y * aSeed.y + .7 * light + 1.6 * twinkle) * clamp(tall / 560., .8, 1.5) * uDpr, 1.);
  vCol = vec4(col, min(alpha, 1.));
}`;

type Make = (vs: string, fs?: string) => { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

/** Blur a picture of numbers, `r` dots to each side, a few times over. */
function blur(from: Float32Array, w: number, h: number, r: number, times = 2) {
  let a = from.slice(), b = new Float32Array(a.length);
  for (let n = 0; n < times * 2; n++) {
    const [len, rows, step, row] = n % 2 ? [h, w, w, 1] : [w, h, 1, w];
    for (let y = 0; y < rows; y++) {
      const o = y * row; let sum = 0; for (let i = -r; i <= r; i++) sum += a[o + Math.max(0, Math.min(len - 1, i)) * step];
      for (let x = 0; x < len; x++) { b[o + x * step] = sum / (2 * r + 1); sum += a[o + Math.min(len - 1, x + r + 1) * step] - a[o + Math.max(0, x - r) * step]; }
    }
    [a, b] = [b, a];
  }
  return a;
}

/** Spread the grains over the photo. */
function sow(img: HTMLImageElement, count: number, day: boolean) {
  const w = WIDE, h = Math.round((w * img.naturalHeight) / img.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, solid = new Float32Array(w * h), tone = new Float32Array(w * h);
  for (let i = 0; i < solid.length; i++) { solid[i] = d[i * 4 + 3] / 255; tone[i] = ((d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255) * solid[i]; }
  const round = blur(solid, w, h, 34), form = blur(tone, w, h, 5), high = round.map((v, i) => v * 0.75 + form[i] * 0.4);
  if (day) for (let i = 0; i < tone.length; i++) tone[i] = solid[i] * Math.max(0, 1 - (tone[i] / Math.max(solid[i], 0.01)) * 1.05) ** 0.85; // ink goes where it is dark
  const sum = new Float32Array(w * h), edge = new Float32Array(w * h); let all = 0;
  for (let i = 0; i < sum.length; i++) {
    const x = i % w, inside = x > 0 && x < w - 1 && i >= w && i < sum.length - w;
    if (inside && solid[i] > 0.25) {
      edge[i] = Math.min(1, 2.2 * Math.hypot(tone[i + 1] - tone[i - 1], tone[i + w] - tone[i - w]) + 0.9 * Math.hypot(solid[i + 1] - solid[i - 1], solid[i + w] - solid[i - w]));
      all += 0.05 + 0.8 * tone[i] ** 1.4 + 1.1 * edge[i];
    }
    sum[i] = all;
  }
  const out = new Float32Array(count * EACH);
  for (let n = 0; n < count; n++) {
    const r = Math.random() * all; let lo = 0, hi = sum.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (sum[mid] < r) lo = mid + 1; else hi = mid; }
    const x = Math.max(4, Math.min(w - 5, lo % w)), y = Math.max(4, Math.min(h - 5, Math.floor(lo / w))), i = y * w + x;
    out.set([((lo % w) + Math.random()) / w, (Math.floor(lo / w) + Math.random()) / h, high[i], (high[i - 4] - high[i + 4]) * 5, (high[i - 4 * w] - high[i + 4 * w]) * 5, Math.min(1, tone[lo] * 1.05 + edge[lo] * 0.4), Math.random(), Math.random(), Math.random(), Math.random()], n * EACH);
  }
  return out;
}

export class Portrait {
  private made; private vao; private count: number; private in_ = 0; private lamp = { x: 0, y: 0, on: 0 }; private lean = { x: 0, y: 0 };
  private wave = { x: 0, y: 0, age: 9 };

  constructor(private gl: WebGL2RenderingContext, make: Make, img: HTMLImageElement, private day: boolean) {
    this.made = make(VS); this.count = Math.round((innerWidth < 760 ? GRAINS_SMALL : GRAINS) * (day ? FINER : 1)); this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, sow(img, this.count, day), gl.STATIC_DRAW);
    for (const [i, size, from] of [[0, 3, 0], [1, 3, 3], [2, 4, 6]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, EACH * 4, from * 4); }
    gl.bindVertexArray(null);
  }

  /** A ring of light runs over the face from here. */
  ripple(x: number, y: number) { this.wave = { x, y, age: 0 }; }

  draw(box: Box, w: number, h: number, dpr: number, time: number, dt: number, still: boolean, pointer: { x: number; y: number; there: number }) {
    const { gl, lamp, lean, wave } = this, { p, u } = this.made, soon = still ? 1 : 1 - Math.exp(-dt * 5);
    this.in_ = still ? 1 : Math.min(1, this.in_ + dt / 2.6); wave.age += dt;
    // while nobody holds the lamp it wanders round the face by itself
    const held = pointer.there > 0.3, x = held ? pointer.x : box.x + box.w * (0.52 + 0.2 * Math.cos(time * 0.55)), y = held ? pointer.y : box.y + box.h * (0.36 + 0.24 * Math.sin(time * 0.8));
    if (!lamp.on) Object.assign(lamp, { x, y }); lamp.on = 1; lamp.x += (x - lamp.x) * soon; lamp.y += (y - lamp.y) * soon;
    lean.x += ((lamp.x / w) * 2 - 1 - lean.x) * soon * 0.6; lean.y += (1 - (lamp.y / h) * 2 - lean.y) * soon * 0.6;
    gl.useProgram(p); gl.bindVertexArray(this.vao);
    gl.uniform2f(u.uView, w, h); gl.uniform4f(u.uBox, box.x, box.y, box.w, box.h); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uIn, this.in_); gl.uniform1f(u.uDay, +this.day);
    gl.uniform1f(u.uGone, still ? 0 : Math.max(0, Math.min(1, (h * 0.1 - box.y) / (h * 0.75)))); gl.uniform2f(u.uLean, still ? 0 : lean.x, still ? 0 : lean.y); gl.uniform3f(u.uLamp, lamp.x, lamp.y, 1);
    gl.uniform4f(u.uWave, wave.x, wave.y, wave.age * 0.75, still ? 0 : Math.max(0, 1 - wave.age / 1.5));
    gl.drawArrays(gl.POINTS, 0, this.count);
  }
}

/**
 * The grains of an icon, spread over its skin. Most lie where it bends and on the light inlays, so its lines glow and it can be
 * told from afar. The length of the normal says which they are: 1 on the skin, 2 on an edge, 3 on an inlay.
 */
export function grainsOf({ corners, faces }: Skin, count: number) {
  const out = new Float32Array(count * 6), many = faces.length / 3, kind = new Uint8Array(many), sum = new Float32Array(many); let all = 0;
  const paint = (c: number) => Math.min(corners[c * 8 + 6], corners[c * 8 + 7]), bend = (a: number, b: number) => corners[a * 8 + 3] * corners[b * 8 + 3] + corners[a * 8 + 4] * corners[b * 8 + 4] + corners[a * 8 + 5] * corners[b * 8 + 5];
  for (let f = 0; f < many; f++) {
    const [a, b, c] = [faces[f * 3], faces[f * 3 + 1], faces[f * 3 + 2]], light = paint(a) + paint(b) + paint(c) < 0;
    kind[f] = light ? 3 : Math.min(bend(a, b), bend(b, c), bend(c, a)) < 0.93 ? 2 : 1; all += [0, 1, 7, 8][kind[f]]; sum[f] = all;
  }
  for (let n = 0; n < count && many; n++) {
    const r = Math.random() * all; let lo = 0, hi = many - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (sum[mid] < r) lo = mid + 1; else hi = mid; }
    let a = Math.random(), b = Math.random(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
    const mix = (k: number) => corners[faces[lo * 3] * 8 + k] * (1 - a - b) + corners[faces[lo * 3 + 1] * 8 + k] * a + corners[faces[lo * 3 + 2] * 8 + k] * b;
    const face = [mix(3), mix(4), mix(5)], long = kind[lo] / (Math.hypot(...face) || 1);
    out.set([mix(0), mix(1), mix(2), face[0] * long, face[1] * long, face[2] * long], n * 6);
  }
  return out;
}
