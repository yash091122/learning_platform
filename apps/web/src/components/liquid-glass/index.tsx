"use client";

/* The glass of GlassButton (liquidglass.onemorethink.dev, MIT; its files here are copied as they are, so do not edit them).
   Only the glass is taken, not its <button>, so our buttons keep their own submit, loading and link behaviour. */
import dynamic from "next/dynamic";

/* drawn with WebGL and a large file, so it arrives after the page; until then the button shows its plain colours */
const GlassLayer = dynamic(
  async () => {
    const [layer, { COHESION }] = await Promise.all([import("./glass-layer"), import("./engine")]);
    /* buttons do not melt into each other: one that springs past another would keep a piece of its colour */
    COHESION.on = false;
    return layer;
  },
  { ssr: false },
);

const mark = (el: HTMLElement | null) => el?.parentElement?.setAttribute("data-glass-host", "");

/* The moving dust and the 3D stage are left out of what clear glass bends: they read back as black.
   Put it first inside a button or link. It swells under the pointer, bends when pressed and stretches when dragged.
   Tinted glass is painted in the button's own background colour; `clear` glass bends what is behind it. */
export function Liquid({ clear }: { clear?: boolean }) {
  return (
    <>
      <i hidden ref={mark} />
      <GlassLayer material={clear ? "clear" : "tinted"} surface={clear ? "hybrid" : undefined} except="canvas" />
    </>
  );
}
