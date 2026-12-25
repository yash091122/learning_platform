// What the course cards of /landing-new-5 are made of: white running into red, soft as silk with a little noise (the wall has its stripes, the cards
// have none). The red comes in when the card lands, and floods it when somebody points at it. The card frames it, see .course in fur.css.
import { GL_LIGHT, GL_PALE, GL_PASTEL, GL_PASTEL_DEEP } from './flavours';
import type { Box } from './wall';

/** `there` is how much of the card there is to see, `lit` whether somebody points at it. */
export interface Pane { box: Box; there: number; lit: boolean }

const VS = `#version 300 es
uniform vec2 uView; uniform vec4 uBox; out vec2 vP;
void main(){
  vP = vec2(gl_VertexID & 1, gl_VertexID >> 1) * uBox.zw; vec2 px = uBox.xy + vP;
  gl_Position = vec4(px.x / uView.x * 2. - 1., 1. - px.y / uView.y * 2., 0., 1.);
}`;
const FS = `#version 300 es
precision highp float;
in vec2 vP; out vec4 o; uniform vec4 uBox, uHow; // time, how much there is, how far the red has come in, how far it has flooded the card
uniform float uOne, uNight; // which card, and whether the page is dark
float grain(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  vec2 p = vP / uBox.zw; float t = uHow.x * .35 + uOne * 1.7, flood = uHow.w;
  // from white behind the words to red behind the icon, along a line that bends slowly like silk
  vec2 q = p + vec2(.07 * sin(p.y * 4.2 + t), .08 * sin(p.x * 4.6 - t * .8));
  float v = q.x * .66 + q.y * .6 - .5 * (1. - uHow.z) + 1.1 * flood;
  float red = smoothstep(.5, .9, v), fold = (.5 + .5 * sin((q.x - q.y * .8) * 7. + t * .6)) * (1. - flood);
  red *= 1. - .3 * fold * smoothstep(.55, .8, v);
  // the noise: strongest where the red thins out, and a little of it everywhere
  float n = grain(floor(gl_FragCoord.xy)) - .5;
  red = clamp(red + n * (.25 * red * (1. - red) + .02), 0., 1.);
  vec3 deep = mix(mix(${GL_LIGHT}, ${GL_PASTEL}, max(.7 * smoothstep(.9, 1.25, v), flood)), ${GL_PASTEL_DEEP}, flood * smoothstep(.95, .5, p.x));
  vec3 c = mix(mix(vec3(1.), ${GL_PALE}, smoothstep(0., .5, red)), deep, smoothstep(.2, 1., red)) * (1. + n * .04 * red);
  if (uNight > 0.) c = mix(vec3(.09, .055, .06), mix(vec3(.6, .09, .12), ${GL_PASTEL_DEEP}, flood), red * mix(.9, 1., flood)) * (1. + n * .06);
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
    all.forEach(({ box, there, lit }, i) => {
      ease(flood, i, +lit, lit ? 5 : 7); ease(open, i, +(there > 0.5), 2.6);
      if (there <= 0 || box.y > h || box.y + box.h < 0 || box.x > w || box.x + box.w < 0) return;
      gl.uniform4f(u.uBox, box.x + 5, box.y + 5, box.w - 10, box.h - 10); // under the frame, never past the card
      gl.uniform1f(u.uOne, i); gl.uniform4f(u.uHow, time, there, open[i], flood[i]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }
}
