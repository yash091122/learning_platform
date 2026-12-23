"use client";

import type { MotionValue } from "motion/react";
import { useEffect, useRef } from "react";

/** One eye of a character render: iris centre and radius in the image's natural pixels. */
export type Gaze = { x: number; y: number; r: number };

const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

// Slides each eye's own pixels (iris, catchlight, sclera) toward the cursor,
// fading the shift to zero around the eye so lids and lashes stay put.
const FRAG = `precision mediump float;
varying vec2 v;
uniform sampler2D t;
uniform vec2 size;
uniform vec4 box;
uniform vec3 e0;
uniform vec3 e1;
uniform vec2 g0;
uniform vec2 g1;
float fall(vec2 q, vec3 e){ return 1. - smoothstep(.85, 1.8, length(q - e.xy) / e.z); }
float edge(vec2 q, vec3 e){ return 1. - smoothstep(1.8, 2., length(q - e.xy) / e.z); }
void main(){
  vec2 q = box.xy + vec2(v.x, 1. - v.y) * box.zw;
  vec2 d = fall(q, e0) * g0 * e0.z + fall(q, e1) * g1 * e1.z;
  float a = max(edge(q, e0), edge(q, e1));
  gl_FragColor = texture2D(t, (q - d) / size) * a;
}`;

const REACH = 260; // px of cursor distance for a full glance
const MAX_X = 0.34; // in iris radii
const MAX_Y = 0.22;

/**
 * Canvas over a character's eyes that makes them follow the cursor.
 * Invisible at rest, so the original render shows untouched.
 */
export function GazeEyes({
  src,
  width,
  height,
  eyes,
  cursorX,
  cursorY,
}: {
  src: string;
  width: number;
  height: number;
  eyes: [Gaze, Gaze];
  cursorX: MotionValue<number>;
  cursorY: MotionValue<number>;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const x0 = Math.min(...eyes.map((e) => e.x - e.r * 2));
  const y0 = Math.min(...eyes.map((e) => e.y - e.r * 2));
  const bw = Math.max(...eyes.map((e) => e.x + e.r * 2)) - x0;
  const bh = Math.max(...eyes.map((e) => e.y + e.r * 2)) - y0;

  useEffect(() => {
    const canvas = ref.current;
    if (!matchMedia("(pointer: fine)").matches) return;
    const gl = canvas?.getContext("webgl", { premultipliedAlpha: true });
    if (!canvas || !gl) return;

    const prog = gl.createProgram()!;
    for (const [type, code] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform2f(u("size"), width, height);
    gl.uniform4f(u("box"), x0, y0, bw, bh);
    gl.uniform3f(u("e0"), eyes[0].x, eyes[0].y, eyes[0].r);
    gl.uniform3f(u("e1"), eyes[1].x, eyes[1].y, eyes[1].r);

    let ready = false;
    const img = new Image();
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      ready = true;
      tick();
    };
    img.src = src;

    const target = [0, 0, 0, 0];
    const cur = [0, 0, 0, 0];
    let raf = 0;

    const aim = () => {
      const cx = cursorX.get();
      const cy = cursorY.get();
      const rect = canvas.getBoundingClientRect();
      eyes.forEach((e, i) => {
        if (cx < 0 || !rect.width)
          return void (target[i * 2] = target[i * 2 + 1] = 0);
        const dx = cx - (rect.left + ((e.x - x0) / bw) * rect.width);
        const dy = cy - (rect.top + ((e.y - y0) / bh) * rect.height);
        const dist = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, dist / REACH);
        target[i * 2] = (dx / dist) * reach * MAX_X;
        target[i * 2 + 1] = (dy / dist) * reach * MAX_Y;
      });
      if (!raf) raf = requestAnimationFrame(tick);
    };

    function tick() {
      raf = 0;
      let moving = false;
      for (let i = 0; i < 4; i++) {
        cur[i] += (target[i] - cur[i]) * 0.12;
        if (Math.abs(target[i] - cur[i]) > 0.0005) moving = true;
      }
      const away = cur.some((c) => Math.abs(c) > 0.004);
      canvas!.style.opacity = ready && away ? "1" : "0";
      if (ready && away) {
        gl!.uniform2f(u("g0"), cur[0], cur[1]);
        gl!.uniform2f(u("g1"), cur[2], cur[3]);
        gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      }
      if (moving) raf = requestAnimationFrame(tick);
    }

    const offX = cursorX.on("change", aim);
    const offY = cursorY.on("change", aim);
    window.addEventListener("scroll", aim, { passive: true });
    return () => {
      offX();
      offY();
      window.removeEventListener("scroll", aim);
      cancelAnimationFrame(raf);
    };
  }, [src, width, height, eyes, x0, y0, bw, bh, cursorX, cursorY]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      width={Math.round(bw)}
      height={Math.round(bh)}
      className="pointer-events-none absolute opacity-0"
      style={{
        left: `${(x0 / width) * 100}%`,
        top: `${(y0 / height) * 100}%`,
        width: `${(bw / width) * 100}%`,
        height: `${(bh / height) * 100}%`,
      }}
    />
  );
}
