// What moves behind the page on /landing-new-6 to -9. jellico/Backdrop.tsx draws them. Each has two layers: the nearer one moves further
// with the mouse and the page, which is what makes it look deep.
import { GL_LIGHT, GL_PALE, GL_PASTEL, GL_TIDE, GL_WORD } from './flavours';

/** `dots` is how many it is drawn with at most, `speed` how fast its clock runs. */
export interface Backdrop { fs: string; dots: number; speed: number }

const HEAD = `precision highp float;
uniform vec2 uView; uniform float uTime; uniform vec3 uLean; // where the mouse leans it, and how many screens the page has been scrolled
float grain(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`;

/** Slow waves, from pale red at the top to pastel red at the foot. The far ones are "Waves" of the 21st.dev Shader Builder; a nearer swell runs in front. */
const waves = `${HEAD}const float SCALE = 2., SWELL = .54, WARP = .042, DETAIL = 1.536, DRIFT = .116, TURN = 5.6549, GRAIN = .02;
float hash(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), u.x), u.y);
}
// fine is how much of each finer layer there is: less of it is smoother
float fbm(vec2 p, float fine){ float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(17., 9.2); a *= fine; } return v; }
vec3 tide(float x){
  float f = clamp(x, 0., 1.) * 3.;
  vec3 c = mix(${GL_TIDE[0]}, ${GL_TIDE[1]}, smoothstep(0., 1., f));
  return mix(mix(c, ${GL_TIDE[2]}, smoothstep(1., 2., f)), ${GL_TIDE[3]}, smoothstep(2., 3., f));
}
// how high up the colours a place is, on waves this near
float wave(vec2 uv, float near, float t){
  float small = min(uView.x, uView.y);
  uv -= uLean.xy * near * .09;
  vec2 p = (uv - .5) * uView / small * SCALE; p.y -= uLean.z * near * SCALE;
  float c = cos(TURN), s = sin(TURN); p = mat2(c, -s, s, c) * p + vec2(.11, -.19) + DRIFT * vec2(sin(t * .31), cos(t * .23));
  p += WARP * (vec2(fbm(p * DETAIL + 4012., .5), fbm(p * DETAIL + vec2(5.2, 1.3), .5)) - .5);
  return uv.y + sin(uv.x * (3. + SWELL * 9.) + t * .8 + uLean.z * near * 2.) * .08 + (fbm(p * 2. / (1. + near * near) + t * .1 + near * 7., .5 - .25 * near) - .5) * SWELL * .6;
}
void main(){
  vec2 uv = gl_FragCoord.xy / uView;
  vec3 c = tide(wave(uv, .35, uTime));
  // the nearer swell: a bright crest with its own shadow under it
  float d = .42 - wave(uv, 1., uTime * 1.25 + 9.), in_ = smoothstep(0., .03, d);
  c = mix(c * (1. - .1 * exp(min(d, 0.) * 14.)), mix(tide(.62 - d * 1.5), vec3(1.), .4 * exp(-max(d, 0.) * 26.)), in_ * .85);
  gl_FragColor = vec4(c + (grain(gl_FragCoord.xy) - .5) * GRAIN, 1.);
}`;

/** Fine red threads on white, which light up round the mouse. After "Neural Noise" by @designali-in on 21st.dev, there on black. */
const nerves = `${HEAD}vec2 turn(vec2 p, float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c) * p; }
float threads(vec2 p, float t, float stir){
  vec2 bent = vec2(0.), sum = vec2(0.); float scale = 8.;
  for (int j = 0; j < 15; j++) {
    p = turn(p, 1.); bent = turn(bent, 1.);
    vec2 layer = p * scale + float(j) + bent - t;
    bent += sin(layer) + 2.4 * stir; sum += (.5 + .5 * cos(layer)) / scale; scale *= 1.2;
  }
  float v = 1.2 * pow(sum.x + sum.y, 3.); return max(0., v + pow(v, 10.) - .5);
}
void main(){
  vec2 uv = gl_FragCoord.xy / uView, wide = vec2(uView.x / uView.y, 1.), mouse = (uv - .5 - .5 * uLean.xy) * wide;
  float stir = .22 * pow(1. - clamp(length(mouse), 0., 1.), 2.), edge = 1. - .6 * length(uv - .5);
  vec2 p = .5 * uv * wide, move = vec2(.09, .06) * uLean.xy + vec2(0., .5 * uLean.z);
  float far = threads(p * 1.5 + 3. - move * .3, uTime * .7, 0.), near = threads(p - move * .8, uTime, stir) * edge;
  vec3 c = mix(vec3(1.), ${GL_PALE}, .75 * min(far, 1.));
  // where threads run together they stay light, and only their edges are red: silk, not paint
  float core = smoothstep(.25, 1.3, near), rim = smoothstep(.05, .4, near) * (1. - core);
  c = mix(c, mix(${GL_PALE}, ${GL_LIGHT}, rim), .9 * smoothstep(0., .45, near)); c = mix(c, ${GL_WORD}, .35 * rim * rim);
  gl_FragColor = vec4(c + (grain(gl_FragCoord.xy) - .5) * .012, 1.);
}`;

/** A red glow that breathes at the foot, and dust hanging in the air at three distances. `colour` mixes `c` from them. */
const air = (colour: string) => `${HEAD}float noise(vec2 p){
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(grain(i), grain(i + vec2(1., 0.)), u.x), mix(grain(i + vec2(0., 1.)), grain(i + vec2(1.)), u.x), u.y);
}
float dust(vec2 p, float near){
  p = p * mix(26., 11., near) + vec2(uLean.x * .5 * near, uLean.y * .4 * near - uLean.z * 5. * near) * -2.; p.y -= uTime * .1 * (.4 + near);
  vec2 cell = floor(p), at = vec2(grain(cell + 3.), grain(cell + 71.)) * .7 + .15; float one = grain(cell + 19.);
  return step(.72, one) * smoothstep(mix(.07, .045, near), 0., length(p - cell - at)) * (.35 + .65 * pow(.5 + .5 * sin(uTime * (.6 + one) + one * 90.), 2.));
}
void main(){
  vec2 uv = gl_FragCoord.xy / uView, p = vec2(uv.x * uView.x / uView.y, uv.y), q = p - .06 * uLean.xy; q.y -= uLean.z * .2;
  float mist = noise(q * 1.8 + uTime * .05) * .6 + noise(q * 4. - uTime * .07) * .4, side = abs(uv.x - .5) * 2.;
  float glow = (1. - smoothstep(0., .75, uv.y - .28 * side * side)) * (.35 + .9 * mist);
  float specks = dust(p, 0.) * .3 + dust(p + 4.7, .5) * .5 + dust(p + 9.1, 1.) * .75;
  ${colour}
  gl_FragColor = vec4(c + (grain(gl_FragCoord.xy) - .5) * .014, 1.);
}`;

const stars = air('vec3 c = vec3(.046, .029, .032) + vec3(.62, .09, .12) * glow * glow * .42 + vec3(1., .72, .7) * specks;');
// far quieter than it could be: people look at it for a long time
const motes = air(`vec3 c = mix(vec3(.988, .98, .973), ${GL_LIGHT}, .13 * min(glow * glow, 1.)); c = mix(c, ${GL_PASTEL}, min(specks * .4, 1.));`);

export const BACKDROPS = {
  waves: { fs: waves, dots: 900_000, speed: -0.727 },
  nerves: { fs: nerves, dots: 1_500_000, speed: 0.8 },
  stars: { fs: stars, dots: 1_800_000, speed: 1 },
  motes: { fs: motes, dots: 1_800_000, speed: 1 },
} satisfies Record<string, Backdrop>;
export type BackdropName = keyof typeof BACKDROPS;
