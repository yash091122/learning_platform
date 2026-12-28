// What the course cards are made of: silk in the colour of the course (lib/course-hue.ts), pale behind the words and running into its
// neighbour in the corner. The colour comes in when the card lands, and floods it when somebody points at it. The card frames it, see .course in fur.css.
import { rgbOf, type Hue } from '@/lib/course-hue';
import type { Box } from './wall';

/** `there` is how much of the card there is to see, `lit` whether somebody points at it. */
export interface Pane { box: Box; there: number; lit: boolean; hue: Hue }
const SHADES = ['base', 'soft', 'main', 'glow', 'flood'] as const;

const VS = `#version 300 es
uniform vec2 uView; uniform vec4 uBox; out vec2 vP;
void main(){
  vP = vec2(gl_VertexID & 1, gl_VertexID >> 1) * uBox.zw; vec2 px = uBox.xy + vP;
  gl_Position = vec4(px.x / uView.x * 2. - 1., 1. - px.y / uView.y * 2., 0., 1.);
}`;
const FS = `#version 300 es
precision highp float;
in vec2 vP; out vec4 o; uniform vec4 uBox, uHow; // time, how much there is, how far the colour has come in, how far it has flooded the card
uniform vec3 uHue[5]; // pale, soft, itself, its neighbour, and what floods it
uniform float uOne, uNight; // which card, and whether the page is dark
float grain(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  vec2 p = vP / uBox.zw; float t = uHow.x * .35 + uOne * 1.7;
  // from pale behind the words to full behind the icon, along a line that bends slowly like silk
  vec2 q = p + vec2(.07 * sin(p.y * 4.2 + t), .08 * sin(p.x * 4.6 - t * .8));
  float v = q.x * .66 + q.y * .6 - .5 * (1. - uHow.z), far = smoothstep(.42, 1.12, v);
  float fold = .5 + .5 * sin((q.x - q.y * .8) * 7. + t * .6);
  vec3 c = mix(uHue[0], uHue[1], smoothstep(0., .55, far)); c = mix(c, uHue[2], smoothstep(.35, 1., far) * (1. - .28 * fold));
  // two slow lights: its neighbour in the lower corner, and a white one that wanders behind the icon
  vec2 low = q - vec2(.96 + .05 * sin(t), .98), high = p - vec2(.66 + .07 * cos(t * .9), .4 + .06 * sin(t * 1.1));
  c = mix(c, uHue[3], .8 * exp(-dot(low, low) * 5.) * uHow.z); c = mix(c, vec3(1.), .42 * exp(-dot(high, high) * 13.) * uHow.z);
  // somebody points at it: the deep colour floods in from the lower corner, darkest behind the words
  float flood = smoothstep(0., .5, uHow.w * 1.9 - (2. - q.x - q.y) * .7);
  c = mix(c, mix(uHue[4], uHue[2], .6 * smoothstep(.75, 1.7, q.x + q.y)), flood);
  if (uNight > 0.) c = mix(vec3(.09, .055, .06), uHue[4], max(far * .8, flood));
  c += (grain(floor(gl_FragCoord.xy)) - .5) * .012; // too fine to see: it keeps the gradient from banding
  vec2 e = abs(vP - uBox.zw * .5) - uBox.zw * .5 + 33.; // as round as the card
  o = vec4(c, 1.) * uHow.y * smoothstep(.5, -.5, length(max(e, 0.)) - 33.);
}`;

type Make = (vs: string, fs: string) => { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

export class Windows {
  private made; private flood: number[] = []; private open: number[] = [];
  constructor(private gl: WebGL2RenderingContext, make: Make, private night = false) { this.made = make(VS, FS); }

  draw(all: Pane[], w: number, h: number, time: number, dt: number) {
    if (!all.length) return;
    const { gl, flood, open } = this, { p, u } = this.made; gl.useProgram(p); gl.bindVertexArray(null); gl.uniform2f(u.uView, w, h); gl.uniform1f(u.uNight, +this.night);
    const ease = (list: number[], i: number, to: number, speed: number) => { const was = list[i] ?? 0; list[i] = was + (to - was) * (1 - Math.exp(-dt * speed)); };
    all.forEach(({ box, there, lit, hue }, i) => {
      ease(flood, i, +lit, lit ? 5 : 7); ease(open, i, +(there > 0.5), 2.6);
      if (there <= 0 || box.y > h || box.y + box.h < 0 || box.x > w || box.x + box.w < 0) return;
      gl.uniform4f(u.uBox, box.x + 5, box.y + 5, box.w - 10, box.h - 10); // under the frame, never past the card
      gl.uniform3fv(u.uHue, SHADES.flatMap((k) => rgbOf(hue[k]))); gl.uniform1f(u.uOne, i); gl.uniform4f(u.uHow, time, there, open[i], flood[i]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }
}
