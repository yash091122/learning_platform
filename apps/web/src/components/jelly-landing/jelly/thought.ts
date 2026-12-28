// The thoughts of the student on /landing-new-5: little clouds of glass, each with two puffs that lead back to his head.
// Only the glass is drawn here. What is in it floats there like anybody else, see `think` in jellico/reel.ts.

/** In pixels. `lit` is how much this is what he is thinking of just now, `stir` how much it is being shaken. */
export interface Thought { x: number; y: number; r: number; head: [number, number]; lit: number; stir: number; seed: number }

const VS = `#version 300 es
uniform vec2 uView; uniform vec3 uAt; out vec2 vP;
void main(){
  vP = (vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.) * 1.6; vec2 px = uAt.xy + vP * uAt.z;
  gl_Position = vec4(px.x / uView.x * 2. - 1., 1. - px.y / uView.y * 2., 0., 1.);
}`;
const FS = `#version 300 es
precision highp float;
in vec2 vP; out vec4 o; uniform vec3 uAt; uniform vec4 uHow; uniform float uPuff, uNight;
// how far outside the cloud, in radii
float cloud(vec2 p){
  p /= mix(vec2(1.12, .98), vec2(1.), uPuff);
  float a = atan(p.y, p.x), t = uHow.x, c = cos(a * 4. + uHow.w + .12 * sin(t * .7 + uHow.w));
  float bumps = mix(.87 + .15 * sqrt(c * c + .012), 1., uPuff);
  return length(p) - bumps - (.012 + .05 * uHow.z) * sin(a * 2. + t * 1.6 + uHow.w) - .01 * sin(a * 3. - t * 1.1);
}
void main(){
  float px = 1. / uAt.z, d = cloud(vP), lit = uHow.y, e = .012;
  float in_ = smoothstep(.7 * px, -.7 * px, d);
  float shade = .17 * exp(-max(cloud(vP - vec2(0., .14)), 0.) * 6.) * smoothstep(1.6, 1.15, length(vP));
  // blown up like a balloon: steep at the rim, flat in the middle
  vec2 out_ = vec2(cloud(vP + vec2(e, 0.)) - d, cloud(vP + vec2(0., e)) - d) / e;
  float k = clamp(1. + d / .5, 0., 1.), steep = k * k; vec3 n = normalize(vec3(out_ * steep * 1.5, 1.15 - steep));
  float rim = pow(k, 3.5), fall = dot(n, normalize(vec3(-.45, -.75, .5)));
  // like a soap bubble: red at the foot, paler on the left than on the right, and they wander slowly
  float round_ = atan(vP.y, vP.x) + .35 * sin(uHow.x * .5 + uHow.w);
  vec3 rose = mix(vec3(1., .72, .72), vec3(1., .64, .64), smoothstep(-.7, .7, cos(round_ + .5)));
  rose = mix(rose, vec3(1., .5, .5), smoothstep(-.1, .95, sin(round_)) * .9); rose = mix(mix(rose, vec3(1.), .32), rose, lit);
  vec3 c = mix(vec3(1., .988, .985), rose, clamp(rim * (.62 - .4 * fall) + (.05 + .1 * lit) * smoothstep(-.6, 1., vP.y), 0., 1.));
  // the window it mirrors at the top left, a small light beside it, and what shines through at the foot
  float glint = pow(max(dot(n, normalize(vec3(-.52, -.66, .55))), 0.), 26.); c = mix(c, vec3(1.), min(1., 1.25 * glint));
  c = mix(c, vec3(1.), .55 * smoothstep(.55, .9, dot(n.xy, vec2(.3, .95))) * smoothstep(0., -.07, d) * smoothstep(-.2, -.1, d));
  if (uNight > 0.) { float film = in_ * (.05 + .5 * rim * (.45 + .55 * lit) + .5 * min(glint, 1.)); o = vec4(mix(rose, vec3(1.), min(glint, 1.)) * film, film); return; } // by night only its edge catches the light
  float a = in_ * mix(.84, .96, rim), under = shade * (1. - in_);
  o = vec4(c * a + vec3(.16, .03, .04) * under, a + under);
}`;

type Make = (vs: string, fs: string) => { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

export class Clouds {
  private made;
  constructor(private gl: WebGL2RenderingContext, make: Make, private night = false) { this.made = make(VS, FS); }

  draw(all: Thought[], w: number, h: number, time: number) {
    if (!all.length) return;
    const { gl } = this, { p, u } = this.made; gl.useProgram(p); gl.bindVertexArray(null); gl.uniform2f(u.uView, w, h); gl.uniform1f(u.uNight, +this.night);
    const blob = (x: number, y: number, r: number, t: Thought, puff: number) => {
      if (r < 1) return;
      gl.uniform3f(u.uAt, x, y, r); gl.uniform4f(u.uHow, time, t.lit, t.stir, t.seed); gl.uniform1f(u.uPuff, puff); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    for (const t of all) {
      const dx = t.head[0] - t.x, dy = t.head[1] - t.y, far = Math.hypot(dx, dy) || 1, gap = Math.min(far - t.r * 1.1, t.r * 0.7 + 22);
      if (gap > 20) for (const [at, size] of [[0.85, 0.08], [0.36, 0.14]]) { const k = (t.r * 1.1 + gap * at) / far; blob(t.x + dx * k, t.y + dy * k + Math.sin(time * 1.4 + t.seed + at * 5) * 2, t.r * size, t, 1); }
      blob(t.x, t.y, t.r, t, 0);
    }
  }
}
