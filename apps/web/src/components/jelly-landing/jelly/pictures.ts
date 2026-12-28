// Puts the drawings of drawings.ts on the page: each is printed once for the page and once for a card that has turned red, and the
// dots it falls into and comes together from are taken off the print. A little grain lies in its shadows.
import { GL_PASTEL } from './flavours';
import { drawing, type Printed } from './drawings';

const SIZE = 640, FEW = 160;
/** How far a drawing reaches from the middle, where 1 is his size. */
const REACH = 1.2, SQUARES = 8;
/** The colour of a dot is kept in its normal, this much further out, so that it cannot be taken for one. */
export const DYED = 10;
export const PICTURE_CORNERS = SQUARES * SQUARES * 6;

export const VS_PICTURE = `#version 300 es
precision highp float;
uniform vec2 uView; uniform mat3 uTurn, uStretch; uniform vec3 uSq[3], uMix[3]; uniform vec2 uAt, uX, uY; uniform float uGathered; out vec2 vAt;
void main(){
  int cell = gl_VertexID / 6, k = gl_VertexID % 6; vec2 c = vec2(cell % ${SQUARES}, cell / ${SQUARES}) + vec2(k == 1 || k == 2 || k == 4, k == 2 || k == 4 || k == 5);
  vAt = c / ${SQUARES}.; vec3 r = uTurn * vec3((vAt * 2. - 1.) * vec2(1., -1.) * ${REACH}, 0.) * (1. - .2 * uGathered), l = clamp(r, -1.3, 1.3), sq = l * l, xy = vec3(l.x * l.y, l.y * l.z, l.z * l.x), v = uStretch * r;
  for (int i = 0; i < 3; i++) v[i] += dot(uSq[i], sq) + dot(uMix[i], xy);
  vec2 px = uAt + uX * v.x + uY * v.y; gl_Position = vec4(px.x / uView.x * 2. - 1., 1. - px.y / uView.y * 2., 0., 1.);
}`;
export const FS_PICTURE = `#version 300 es
precision highp float;
in vec2 vAt; out vec4 o; uniform sampler2D uPic, uPicRed; uniform float uOnRed, uClean; uniform vec3 uHow; // time, how much of it is there, how many grains lie side by side
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  float chance = hash(floor(vAt * uHow.z)), edge = uHow.y * 1.1 - .05 - .3 * chance - .7 * (1. - vAt.y); if (uHow.y < 1. && edge < 0.) discard;
  vec4 c = mix(texture(uPic, vAt), texture(uPicRed, vAt), uOnRed);
  // grain, where it is not on a card: dark towards the lower right, light towards the upper left, hardly any on what is white, and now and then a gleam that runs over it
  float slope = dot(vAt - .5, vec2(.75, .85)), run = slope - (mod(uHow.x * .35, 3.4) - 1.2);
  float bright = min(c.g, c.b); float rough = 1. - uClean; c.rgb *= 1. - rough * .26 * (1. - .8 * smoothstep(.55, .85, bright)) * step(chance, smoothstep(-.05, .6, slope) * .5); c.rgb += rough * c.a * .14 * step(chance, smoothstep(.1, .6, -slope) * .5) + c.a * .16 * exp(-run * run * 60.);
  if (uHow.y < 1.) c.rgb = mix(c.rgb, ${GL_PASTEL} * c.a, 1. - smoothstep(0., .1, edge)); // where it is still closing it glows
  o = min(c, c.a);
}`;

type Print = Record<Printed, HTMLCanvasElement>;
export interface Picture { print: Print; dots: Float32Array }

async function print(name: string, on: Printed) {
  const img = new Image(); img.src = `data:image/svg+xml,${encodeURIComponent(drawing(name, on))}`; await img.decode();
  const c = document.createElement('canvas'); c.width = c.height = SIZE; c.getContext('2d')!.drawImage(img, 0, 0, SIZE, SIZE); return c;
}

/** Print it, and take `most` dots off it: a place and a colour. */
export async function picture(name: string, most: number): Promise<Picture> {
  const [page, red] = await Promise.all([print(name, 'page'), print(name, 'red')]), c = document.createElement('canvas'); c.width = c.height = FEW;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(page, 0, 0, FEW, FEW); const d = g.getImageData(0, 0, FEW, FEW).data, inside: number[] = [];
  for (let i = 0; i < FEW * FEW; i++) if (d[i * 4 + 3] > 128) inside.push(i);
  const dots = new Float32Array(most * 6), at = (v: number) => (((v + Math.random()) / FEW) * 2 - 1) * REACH;
  for (let n = 0; n < most; n++) { const i = inside[Math.floor(Math.random() * inside.length)]; dots.set([at(i % FEW), -at(Math.floor(i / FEW)), 0, ...[0, 1, 2].map((k) => d[i * 4 + k] / 255 + DYED)], n * 6); }
  return { print: { page, red }, dots };
}

/** The prints on the graphics card. */
export class Pictures {
  private hung = new Map<Picture, WebGLTexture[]>();
  private wall: WebGLVertexArrayObject;
  constructor(private gl: WebGL2RenderingContext) { this.wall = gl.createVertexArray()!; }

  /** Draw it with the program that is in use. */
  draw(p: Picture, u: Record<string, WebGLUniformLocation | null>) {
    const { gl } = this; let had = this.hung.get(p); if (!had) this.hung.set(p, (had = [p.print.page, p.print.red].map((c) => this.hang(c))));
    had.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.uPic, 0); gl.uniform1i(u.uPicRed, 1); gl.bindVertexArray(this.wall); gl.drawArrays(gl.TRIANGLES, 0, PICTURE_CORNERS);
  }

  private hang(c: HTMLCanvasElement) {
    const { gl } = this, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    return t;
  }
}
