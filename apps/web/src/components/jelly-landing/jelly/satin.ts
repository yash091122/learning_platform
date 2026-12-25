// Solid skin for the shapes on /landing-new-5: black lacquer with porcelain inlays, lit like a product in a studio. While he turns
// from one thing into the next, the old skin comes apart in grains and the new one closes from the bottom up.
import { GL_LIGHT, GL_PASTEL } from './flavours';
import { CORNER, type Skin } from './skin';

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec2 aPaint;
uniform vec2 uView; uniform mat3 uTurn, uStretch; uniform vec3 uSq[3], uMix[3]; uniform vec2 uAt, uX, uY, uZ; uniform float uGathered;
out vec3 vIn, vOut, vNor; out vec2 vPaints;
void main(){
  vec3 r = uTurn * aPos * (1. - .2 * uGathered), l = clamp(r, -1.3, 1.3), sq = l * l, xy = vec3(l.x * l.y, l.y * l.z, l.z * l.x), v = uStretch * r;
  for (int i = 0; i < 3; i++) v[i] += dot(uSq[i], sq) + dot(uMix[i], xy);
  vIn = aPos; vOut = r; vNor = uTurn * aNor; vPaints = aPaint;
  vec2 px = uAt + uX * v.x + uY * v.y + uZ * v.z;
  gl_Position = vec4(px.x / uView.x * 2. - 1., 1. - px.y / uView.y * 2., -v.z * .3, 1.);
}`;

const FS = `#version 300 es
precision highp float;
in vec3 vIn, vOut, vNor; in vec2 vPaints; out vec4 o;
uniform float uGrain, uOnRed; // what lies under the grains, 1: by night, 2: by day; and whether it stands on a red card
uniform vec3 uHow; // time, how much of it is there, glow
float hash(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
const vec3 RED = ${GL_PASTEL}, PALE = ${GL_LIGHT}; // the reds of the page
float lit(vec2 p, vec2 at, vec2 half_, float blur){ vec2 q = abs(p - at) - half_; return 1. - smoothstep(-blur, blur, max(q.x, q.y)); }
// the studio they stand in, as a mirror sees it: a large window over the left shoulder, a tall light with a red glow round it at the right, and the red of the cloud below
vec3 studio(vec3 r, float blur){
  vec2 p = r.xy / (1. + max(r.z, -.7)); p += vec2(.32, -.32) * p.yx;
  vec3 c = mix(vec3(.012), vec3(.13, .13, .15), smoothstep(-.5, .9, r.y));
  c += lit(p, vec2(-.42, .5), vec2(.52, .4), .02 + blur) * mix(.5, 1.15, smoothstep(.05, .7, p.y));
  c += RED * .8 * smoothstep(.3, .95, r.x + .1 * r.y) + .8 * lit(p, vec2(.9, .25), vec2(.05, .6), .04 + blur);
  return c + RED * 1.2 * smoothstep(.2, .95, -r.y);
}
void main(){
  vec3 n = normalize(vNor), eye = normalize(vec3(-vOut.xy * .62, 1.)), lamp = normalize(vec3(-.5, .66, .62));
  float edge = uHow.y * 1.1 - .05 - .3 * hash(floor(vIn * 110.)) - .7 * (.5 + .38 * vIn.y); if (uHow.y < 1. && edge < 0.) discard;
  float fall = max(dot(n, lamp), 0.), side = 1. - clamp(dot(n, eye), 0., 1.), coat = .34 + .66 * pow(side, 3.), under = smoothstep(-.15, .9, dot(n, vec3(.3, -.9, .1)));
  float bent = length(fwidth(n)), calm = 1. / (1. + 12. * bent * bent); // where it bends within a dot the picture is blurred, or it would sparkle
  vec3 mirror = mix(vec3(.2), studio(reflect(-eye, n), min(bent, .6)), calm);
  float shine = pow(max(dot(n, normalize(lamp + eye)), 0.), 160.) * calm;
  // lacquer: nearly nothing of its own, everything it mirrors, and red light creeping round the lower edges
  vec3 black = mix(vec3(.012, .01, .016), vec3(.07, .065, .07), smoothstep(-.6, 1.1, vOut.x + vOut.y)) + .05 * fall + mirror * coat + RED * .7 * max(under, smoothstep(.2, .9, n.x)) * pow(side, 1.2) + shine;
  // porcelain
  vec3 white = mix(mix(vec3(1., .5, .5), vec3(.84, .76, .76), smoothstep(-.3, .6, n.x)), vec3(1.), smoothstep(.0, .78, fall + .1 * n.z)) * (1. - .3 * pow(side, 1.5)) + .08 * mirror;
  white = mix(white, vec3(1., .5, .5), .7 * under * under) + shine;
  // now and then a gleam runs over it
  black += PALE * .9 * smoothstep(.35, .95, -n.x) * pow(side, .8);
  float gleam = dot(vOut.xy, vec2(.86, .5)) - (mod(uHow.x * .5, 4.4) - 1.8) * 1.3; black += vec3(1., .86, .86) * .42 * exp(-gleam * gleam * 26.) * (.4 + .6 * n.z);
  float vPaint = vPaints.x, w = fwidth(vPaint) + .003, seam = 1. - smoothstep(0., .04, vPaint); // the inlays are let in: a fine dark line runs round them
  vec3 col = mix(black * (1. - .65 * seam), white, 1. - smoothstep(-w, w, vPaint));
  // what is let into a face shades from white to pale red towards the foot
  col = mix(col, col * vec3(1., .8, .8), (1. - smoothstep(-w, w, vPaint)) * smoothstep(.5, -.9, vIn.y) * smoothstep(.8, 1., n.z));
  // red: a light that is on, and breathes
  col = mix(col, RED * (.86 + .14 * sin(uHow.x * 3.)) + .25 * mirror * coat + shine, 1. - smoothstep(-fwidth(vPaints.y) - .003, fwidth(vPaints.y) + .003, vPaints.y));
  if (uHow.y < 1.) col = mix(col, RED * 1.2, 1. - smoothstep(0., .1, edge)); // where it is still closing it glows
  col += .4 * uHow.z;
  if (uGrain > 0.) {
    float inlay = 1. - smoothstep(-w, w, vPaint), on = 1. - smoothstep(-fwidth(vPaints.y) - .003, fwidth(vPaints.y) + .003, vPaints.y), closing = uHow.y < 1. ? 1. - smoothstep(0., .1, edge) : 0.;
    // by night a dark body with a lit red rim, and what is let in shines
    vec3 body = black * .5 + RED * .75 * pow(side, 1.6) + RED * .1 * fall, let_in = mix(vec3(1., .66, .64), vec3(1., .93, .91), smoothstep(-.7, .8, vIn.y + .4 * fall)), lamp_ = RED * 1.1;
    // by day he is printed flat: plain ink with a red line along its folds and where it bends away, and what is let in is red, or white on a red card
    float flat_ = step(1.5, uGrain);
    if (flat_ > 0.) { body = mix(vec3(.13, .035, .05), mix(RED, vec3(1., .95, .94), uOnRed), max(smoothstep(.35, .6, 1. - n.z), smoothstep(.06, .2, bent))); let_in = mix(RED, vec3(1., .95, .94), uOnRed); lamp_ = RED; }
    col = mix(mix(mix(body * (1. - .5 * seam * (1. - flat_)), let_in, inlay), lamp_, on), RED * 1.2, closing) + (shine * .6 + .25 * uHow.z) * (1. - flat_);
  }
  o = vec4(min(col, 1.), 1.);
}`;

interface Shell { vao: WebGLVertexArrayObject; count: number }

export class Satin {
  static readonly VS = VS; static readonly FS = FS;
  private shells = new Map<Skin, Shell>();
  constructor(private gl: WebGL2RenderingContext) {}

  /** Draw this skin with the program that is in use. */
  draw(skin: Skin) { const { vao, count } = this.shell(skin); this.gl.bindVertexArray(vao); this.gl.drawElements(this.gl.TRIANGLES, count, this.gl.UNSIGNED_INT, 0); }

  private shell(skin: Skin): Shell {
    const had = this.shells.get(skin); if (had) return had;
    const { gl } = this, vao = gl.createVertexArray()!; gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, skin.corners, gl.STATIC_DRAW);
    for (const [i, size, from] of [[0, 3, 0], [1, 3, 3], [2, 2, 6]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, CORNER * 4, from * 4); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, skin.faces, gl.STATIC_DRAW);
    const made = { vao, count: skin.faces.length }; this.shells.set(skin, made); return made;
  }
}
