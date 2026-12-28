"use client";

// The loading screen of the landing page. It is part of the HTML, so it is there at once: the G is drawn by CSS while the page
// loads behind it. Once that is ready it comes straight at us until all is white, and the white clears to show the page.
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import { PASTEL } from "../jelly/flavours";
import { splash } from "../lib/splash";
import { still } from "../lib/dom";
import "./splash.css";

const PARTS = ["M561 187 A255 255 0 1 0 561 548 L487 473 A150.5 150.5 0 1 1 487 261 Z", "M382 368 H531 L636 472 H487 Z"];
/** In the drawing: its middle, which never leaves the middle of the screen, how much of it is still to be seen at the end, and how wide it is. */
const MIDDLE = [381, 372], LEFT = 190, WIDE = 560;
/** Its middle is red, so on the way the white swells by this much and closes over it from all sides. */
const SWELL = 230;
/** Seconds until the G is drawn and filled, and the longest anybody waits for the page. */
const DRAWN = 1.9, LONGEST = 8;

/** Wait until the browser has done the heavy work and draws evenly again, or the flight would stutter. */
const steady = () => new Promise<void>((done) => {
  const start = performance.now(); let then = start, even = 0;
  const look = (now: number) => { even = now - then < 24 ? even + 1 : 0; then = now; if (even > 8 || now - start > 1500) done(); else requestAnimationFrame(look); };
  requestAnimationFrame(look);
});

let seen = false;

export function Splash() {
  const box = useRef<HTMLDivElement>(null), mark = useRef<SVGGElement>(null), [over, setOver] = useState(seen);

  useEffect(() => {
    const el = box.current, g = mark.current; if (!el || !g) return;
    let left = false, ready = () => {}; const there = new Promise<void>((done) => { ready = done; });
    const open = splash.cover(ready), at = { fly: 0, breath: 1 }, calm = still();
    el.style.animation = "none"; // from here on it is not left to the CSS to clear it away

    const most = () => (Math.hypot(innerWidth, innerHeight) / 2 / LEFT) * (WIDE / g.ownerSVGElement!.clientWidth), late = gsap.parseEase("sine.in");
    const draw = () => {
      const [x, y] = MIDDLE;
      g.setAttribute("transform", `translate(${x} ${y}) scale(${most() ** at.fly * at.breath}) translate(${-x} ${-y})`);
      g.style.setProperty("--swell", String(SWELL * late(gsap.utils.clamp(0, 1, (at.fly - 0.4) / 0.55))));
    };
    const wait = (seconds: number) => new Promise<void>((done) => { setTimeout(done, seconds * 1000); });

    const scene = gsap.timeline({ paused: true });
    if (!calm) scene
      .to(at, { breath: 0.88, duration: 0.42, ease: "sine.inOut", onUpdate: draw }) // a step back first
      .to(at, { fly: 1, breath: 1, duration: 1.15, ease: "power2.in", onUpdate: draw })
      .set(el, { backgroundColor: "var(--color-white)" });
    scene.call(open).to(el, { opacity: 0, duration: calm ? 0.3 : 0.75, ease: "sine.inOut" }, "+=0.05").call(() => { seen = true; setOver(true); });

    void (async () => {
      // the drawing began with the HTML, so what has passed since then counts
      const drawn = Math.max(0, DRAWN - ((g.querySelector("path")?.getAnimations()[0]?.currentTime as number | undefined) ?? 0) / 1000);
      await Promise.all([wait(calm ? 0.6 : drawn), Promise.race([there, wait(LONGEST)])]);
      if (!left && !calm) await steady();
      if (!left) { el.classList.add("off"); scene.play(); }
    })();
    return () => { left = true; scene.kill(); open(); };
  }, []);

  if (over) return null;
  return (
    <div ref={box} className="splash" style={{ backgroundColor: PASTEL }} role="img" aria-label="Gradnex is loading">
      <svg viewBox="101 92 560 560" aria-hidden="true">
        <g ref={mark}>
          {PARTS.map((d) => <path key={d} className="line" pathLength={1} d={d} />)}
          <g className="fill">{PARTS.map((d) => <path key={d} d={d} />)}</g>
        </g>
      </svg>
    </div>
  );
}
