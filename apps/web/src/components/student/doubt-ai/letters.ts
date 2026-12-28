/* Which pixels a piece of text covers, so grains can take its shape. */

const pad = typeof document === "undefined" ? null : document.createElement("canvas");
const pen = pad?.getContext("2d", { willReadFrequently: true });

function inked(draw: (c: CanvasRenderingContext2D) => void, w: number, h: number) {
  const out: number[] = [];
  if (!pad || !pen || w < 1 || h < 1) return out;
  pad.width = Math.ceil(w);
  pad.height = Math.ceil(h);
  draw(pen);
  const { data } = pen.getImageData(0, 0, pad.width, pad.height);
  for (let i = 3; i < data.length; i += 4) if (data[i] > 120) out.push(((i >> 2) % pad.width) + 0.5, Math.floor((i >> 2) / pad.width) + 0.5);
  return out;
}

const fontOf = (el: Element, size?: number) => {
  const s = getComputedStyle(el);
  return `${s.fontWeight} ${size ? `${size}px` : s.fontSize} ${s.fontFamily}`;
};

/** The points of one word (or line of code) as it stands on the page, from its top left corner. */
const known = new Map<string, number[]>();
export function wordPoints(el: Element, w: number, h: number) {
  const font = fontOf(el);
  const text = el.textContent ?? "";
  const key = `${font}|${text}`;
  let pts = known.get(key);
  if (!pts) {
    pts = inked((c) => {
      c.font = font;
      c.textBaseline = "middle";
      c.fillText(text, 0, h / 2);
    }, w, h);
    known.set(key, pts);
  }
  return pts;
}

/** A sentence twice: small, where it was typed, and large in the middle of `box`. Point n is the same spot of the same letter in both. */
export function sentencePoints(text: string, field: HTMLElement, origin: DOMRect, box: { cx: number; cy: number; w: number; h: number }) {
  if (!pen) return null;
  const words = text.slice(0, 260).split(/\s+/);
  let size = Math.min(60, box.w / 9);
  let lines: string[] = [];
  let wide = 0;
  for (; ; size *= 0.92) {
    pen.font = fontOf(field, size);
    lines = [];
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (line && pen.measureText(next).width > box.w) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
    wide = Math.max(...lines.map((l) => pen.measureText(l).width));
    if (size < 13 || (wide <= box.w && lines.length * size * 1.2 <= box.h)) break;
  }
  const high = lines.length * size * 1.2;
  const pts = inked((c) => {
    c.font = fontOf(field, size);
    c.textAlign = "center";
    c.textBaseline = "middle";
    lines.forEach((l, i) => c.fillText(l, wide / 2, (i + 0.5) * size * 1.2));
  }, wide, high);
  const css = getComputedStyle(field);
  const r = field.getBoundingClientRect();
  const s = parseFloat(css.fontSize) / size;
  const left = r.left - origin.left + parseFloat(css.paddingLeft);
  const top = r.top - origin.top + parseFloat(css.paddingTop);
  const from = new Float32Array(pts.length);
  const to = new Float32Array(pts.length);
  for (let i = 0; i < pts.length; i += 2) {
    from[i] = left + pts[i] * s;
    from[i + 1] = top + pts[i + 1] * s;
    to[i] = box.cx - wide / 2 + pts[i];
    to[i + 1] = box.cy - high / 2 + pts[i + 1];
  }
  return { from, to };
}
