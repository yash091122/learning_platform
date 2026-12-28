// What moves behind the page on /landing-new-6 and -7, and leans with the mouse and the scrolling. The pictures are in jelly/backdrops.ts.
import { useEffect, useRef } from 'react';
import { BACKDROPS, type Backdrop, type BackdropName } from '../jelly/backdrops';

const VS = `attribute vec2 aAt; void main(){ gl_Position = vec4(aAt, 0., 1.); }`;

/** Start one on a canvas. Gives back what stops them, or nothing where they cannot be drawn. */
function flow(canvas: HTMLCanvasElement, { fs, dots, speed }: Backdrop, moving: () => boolean, soft: boolean) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as const) {
    const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
  }
  gl.bindAttribLocation(program, 0, 'aAt'); gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name), view = at('uView'), time = at('uTime'), lean = at('uLean');

  const still = matchMedia('(prefers-reduced-motion: reduce)'), off = new AbortController(), { signal } = off;
  const to = { x: 0, y: 0 }, now = { x: 0, y: 0, down: scrollY / innerHeight };
  let frame = 0, then = 0, t = 0;

  const most = soft ? dots / 2 : dots;
  const draw = (ms: number) => {
    if (soft && !still.matches && ms - then < 30) { frame = requestAnimationFrame(draw); return; } // every other frame is enough behind a page of cards
    const dt = Math.min(0.1, (ms - then) / 1000), follow = 1 - Math.exp(-5 * dt); then = ms;
    if (!still.matches) {
      if (moving()) t += dt * speed;
      now.x += (to.x - now.x) * follow; now.y += (to.y - now.y) * follow; now.down += (scrollY / innerHeight - now.down) * (1 - Math.exp(-14 * dt));
      frame = requestAnimationFrame(draw);
    }
    gl.uniform2f(view, canvas.width, canvas.height); gl.uniform1f(time, t); gl.uniform3f(lean, now.x, now.y, now.down); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const restart = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); };
  const resize = () => {
    const k = Math.min(devicePixelRatio || 1, Math.sqrt(most / (innerWidth * innerHeight)));
    canvas.width = Math.round(innerWidth * k); canvas.height = Math.round(innerHeight * k); gl.viewport(0, 0, canvas.width, canvas.height); restart();
  };
  addEventListener('resize', resize, { signal }); still.addEventListener('change', restart, { signal });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { to.x = (e.clientX / innerWidth) * 2 - 1; to.y = 1 - (e.clientY / innerHeight) * 2; } }, { signal, passive: true });
  document.documentElement.addEventListener('pointerleave', () => { to.x = to.y = 0; }, { signal });
  resize();
  return () => { off.abort(); cancelAnimationFrame(frame); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}

/** `moving` is off while the page has been told to hold still. `soft` draws it cheaper, for the pages people work in. */
export function BackdropCanvas({ name, moving, soft = false }: { name: BackdropName; moving: boolean; soft?: boolean }) {
  const box = useRef<HTMLDivElement>(null), on = useRef(moving);
  useEffect(() => { on.current = moving; }, [moving]);
  useEffect(() => {
    const canvas = document.createElement('canvas'); box.current!.append(canvas); // a new one each time: a canvas cannot be used again once it has been let go
    const stop = flow(canvas, BACKDROPS[name], () => on.current, soft); if (!stop) canvas.remove();
    return () => { stop?.(); canvas.remove(); };
  }, [name, soft]);
  return <div ref={box} className={`set backdrop ${name}`} aria-hidden="true" />;
}
