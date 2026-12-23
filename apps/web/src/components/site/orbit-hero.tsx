"use client";

import Image from "next/image";
import { useScroll, useTransform } from "motion/react";
import {
  useEffect,
  useRef,
  type ComponentType,
  type CSSProperties,
} from "react";
import { STATS } from "@/lib/catalog";
import {
  AwardIcon,
  ChartIcon,
  ChatIcon,
  CodeIcon,
  FileIcon,
  VideoIcon,
} from "../icons";
import { ParallaxItem, useSceneMotion } from "./scene-motion";

/* Hero stage behind and under the headline: a student with a tilted ring of
   curved cards orbiting their head, two floating cards, a spinning badge and
   corner notes. Laid out on a 1440-wide stage (rows 150-981 of the design) that
   CSS scales to the page width; phones see the centre 760px.
   Styles and keyframes: `.orbit-*` in globals.css. */

type Tone = "brand" | "violet" | "mint" | "sky" | "blush" | "butter";
type Icon = ComponentType<{ width?: number; height?: number }>;
type Face =
  | { kind: "card"; tone: Tone; icon: Icon; title: string; note: string }
  | { kind: "tile"; src: string; pos?: string }
  | { kind: "glass" }
  | { kind: "ink" };

const IMG = "/hero/orbit";

// [centre angle, arc width (deg), y offset, height, face]
const PANELS: [number, number, number, number, Face][] = [
  [
    -18.1,
    33.5,
    -34.3,
    84.2,
    {
      kind: "card",
      tone: "brand",
      icon: CodeIcon,
      title: "DSA",
      note: "One problem a day.",
    },
  ],
  [
    -4.9,
    29.2,
    102,
    74.5,
    {
      kind: "card",
      tone: "violet",
      icon: VideoIcon,
      title: "Live class",
      note: "Tue · Thu, 7:30 PM",
    },
  ],
  [
    47.3,
    38.9,
    43.6,
    74.1,
    {
      kind: "card",
      tone: "mint",
      icon: ChatIcon,
      title: "Mock round",
      note: "Honest feedback.",
    },
  ],
  [-41.5, 29.6, 86.4, 89.7, { kind: "tile", src: `${IMG}/tile-peak.webp` }],
  [
    44.3,
    29,
    157.6,
    75.6,
    { kind: "tile", src: `${IMG}/tile-moon.webp`, pos: "70% 100%" },
  ],
  [
    -103.8,
    24,
    -30,
    92,
    {
      kind: "card",
      tone: "sky",
      icon: FileIcon,
      title: "Resume",
      note: "Tutor reviewed.",
    },
  ],
  [112.6, 20.8, -22, 90, { kind: "ink" }],
  [-105.2, 21, 90.9, 73, { kind: "tile", src: `${IMG}/tile-sky.webp` }],
  [-127.3, 16, 72.5, 78, { kind: "glass" }],
  [
    115.5,
    25,
    120,
    70,
    {
      kind: "card",
      tone: "blush",
      icon: ChartIcon,
      title: "Progress",
      note: "Know what to fix.",
    },
  ],
  [
    150,
    22,
    -30,
    92,
    {
      kind: "card",
      tone: "butter",
      icon: AwardIcon,
      title: "Certificate",
      note: "Verified, shareable.",
    },
  ],
  [178, 26, 70, 84, { kind: "tile", src: `${IMG}/tile-peak.webp` }],
  [-150, 22, -25, 100, { kind: "glass" }],
  [-175, 18, 150, 50, { kind: "glass" }],
];

const R = 339; // ring radius
const STEP = 3.4; // max degrees per strip, so panels look curved
const RING_SECONDS = 46;
const RAD = Math.PI / 180;

const soft = (tone: Tone, pct: number) =>
  `color-mix(in oklab, var(--color-${tone}) ${pct}%, white)`;

function FaceView({ face, w, h }: { face: Face; w: number; h: number }) {
  const size: CSSProperties = { width: w, height: h };
  if (face.kind === "tile")
    return (
      <div
        className="orbit-face orbit-tile"
        style={{
          ...size,
          backgroundImage: `url(${face.src})`,
          backgroundPosition: face.pos ?? "50% 40%",
        }}
      />
    );
  if (face.kind === "glass")
    return <div className="orbit-face orbit-glass" style={size} />;
  if (face.kind === "ink")
    return <div className="orbit-face orbit-ink" style={size} />;
  const I = face.icon;
  return (
    <div className="orbit-face orbit-glass" style={size}>
      <div className="orbit-ct">
        <i
          className="absolute left-5 top-1/2 -mt-[14px] grid size-7 place-items-center rounded-[9px] text-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.6)]"
          style={{
            background: `linear-gradient(150deg, ${soft(face.tone, 55)}, var(--color-${face.tone}))`,
          }}
        >
          <I width={14} height={14} />
        </i>
        <b
          className="absolute left-[58px] text-[19.5px] font-bold leading-5 tracking-[-0.03em] text-ink"
          style={{ top: h / 2 - 21 }}
        >
          {face.title}
        </b>
        <small
          className="absolute left-[58px] whitespace-nowrap text-[10.5px] font-medium text-muted"
          style={{ top: h / 2 + 4 }}
        >
          {face.note}
        </small>
      </div>
    </div>
  );
}

/* One panel = thin vertical strips placed on a cylinder, so it bends with the ring. */
function Panel({ panel }: { panel: (typeof PANELS)[number] }) {
  const [phi, arc, y, h, face] = panel;
  const n = Math.ceil(arc / STEP);
  const d = arc / n;
  const w = R * arc * RAD;
  const slice = w / n;
  const chord = 2 * R * Math.sin((d * RAD) / 2) + 1.2;
  return (
    <div className="orbit-pnl" data-phi={phi}>
      {Array.from({ length: n }, (_, i) => (
        <div
          key={i}
          className="orbit-st"
          style={{
            width: chord,
            height: h,
            left: -chord / 2,
            top: y - h / 2,
            transform: `rotateY(${(phi - arc / 2 + d * (i + 0.5)).toFixed(3)}deg) translateZ(${(R * Math.cos((d * RAD) / 2)).toFixed(2)}px)`,
          }}
        >
          <div
            className="absolute top-0"
            style={{ left: -(i * slice) - (chord - slice) / 2 }}
          >
            <FaceView face={face} w={w} h={h} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* Spins the ring; panels facing away turn into plain backs. Paused off-screen. */
function useRing(still: boolean) {
  const spin = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = spin.current;
    if (!el) return;
    const panels = [...el.querySelectorAll<HTMLElement>(".orbit-pnl")].map(
      (p) => ({
        el: p,
        phi: Number(p.dataset.phi),
      }),
    );
    const place = (a: number) => {
      el.style.transform = `rotateY(${a.toFixed(2)}deg)`;
      for (const p of panels)
        p.el.toggleAttribute("data-bk", Math.cos((p.phi + a) * RAD) < 0.02);
    };
    place(0);
    if (still) return;

    let raf = 0;
    let angle = 0;
    let last = 0;
    let visible = true;
    const frame = (now: number) => {
      angle += ((now - (last || now)) / 1000) * (360 / RING_SECONDS);
      last = now;
      place(angle);
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      last = 0;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    });
    io.observe(el.closest(".orbit-wrap")!);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [still]);
  return spin;
}

const STAR =
  "M0-15C1-4 3-1.6 13 0C3 1.6 1 4 0 15C-1 4-3 1.6-13 0C-3-1.6-1-4 0-15Z";

export function OrbitStage() {
  const wrap = useRef<HTMLDivElement>(null);
  const { px, py, reduce } = useSceneMotion(wrap);
  const spin = useRing(reduce);

  // scroll parallax: layers drift apart as the hero leaves the screen
  const { scrollY } = useScroll();
  const drift = useTransform(scrollY, [0, 700], [0, -100], { clamp: true });
  const layer = (depth: number, factor: number) => ({
    depth,
    px,
    py,
    scrollY: drift,
    scrollFactor: factor,
    reduce,
  });

  return (
    <div ref={wrap} aria-hidden className="orbit-wrap">
      <div className="orbit-stage">
        {/* connector lines from the floating cards into the ring */}
        <ParallaxItem
          {...layer(18, 0.25)}
          className="absolute inset-0 hidden lg:block"
        >
          <svg
            className="absolute inset-0 overflow-visible"
            viewBox="0 0 1440 831"
            fill="none"
          >
            {[
              "M219 296C219 370 262 448 420 462",
              "M1216 398C1214 454 1176 496 1016 512",
            ].map((d, i) => (
              <g key={d}>
                <path d={d} pathLength={1} className="orbit-line" />
                <path
                  d={d}
                  pathLength={1}
                  className={`orbit-pulse ${i ? "[animation-delay:4.4s]" : ""}`}
                />
              </g>
            ))}
          </svg>
        </ParallaxItem>

        {/* the student and the ring, one 3D scene */}
        <ParallaxItem {...layer(8, -0.3)} className="absolute inset-0">
          <div className="orbit-scene">
            <div className="orbit-man">
              <Image
                src={`${IMG}/student.webp`}
                alt=""
                fill
                priority
                sizes="(min-width: 1440px) 720px, (min-width: 768px) 50vw, 95vw"
                className="object-cover"
              />
            </div>
            <div className="orbit-ringwrap">
              <div className="orbit-orb">
                <div className="orbit-path" />
                <div ref={spin} className="orbit-spin">
                  {PANELS.map((p) => (
                    <Panel key={p[0]} panel={p} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </ParallaxItem>

        {/* floating cards */}
        <ParallaxItem
          {...layer(22, 0.35)}
          className="absolute left-[110px] top-[114px] hidden lg:block"
        >
          <div className="orbit-card orbit-pop-l -rotate-6">
            <div className="orbit-float">
              <span className="flex size-[34px] items-center justify-center gap-[2.4px] rounded-full bg-live/15">
                {[5, 11, 16, 11, 5].map((h, i) => (
                  <b
                    key={i}
                    className="orbit-eq w-[2px] rounded-full bg-live"
                    style={{ height: h, animationDelay: `${-i * 0.17}s` }}
                  />
                ))}
              </span>
              <h4 className="mt-5 text-[17.5px] font-bold leading-[1.18] tracking-[-0.03em]">
                Live class
                <br />
                tonight, 7:30 PM
              </h4>
              <p className="mt-3 text-[13.5px] leading-[1.3] text-muted">
                Join opens 10 min
                <br />
                before it starts.
              </p>
            </div>
          </div>
        </ParallaxItem>
        <ParallaxItem
          {...layer(24, 0.4)}
          className="absolute left-[1137px] top-[216px] hidden lg:block"
        >
          <div className="orbit-card orbit-pop-r h-[185px] w-[187px] rotate-[8deg]">
            <div className="orbit-float orbit-float-b">
              <span className="flex">
                {[0, 1, 2].map((i) => (
                  <Image
                    key={i}
                    src={`${IMG}/mentor-${i}.webp`}
                    alt=""
                    width={30}
                    height={30}
                    className="-mr-2 size-[30px] rounded-full ring-2 ring-white"
                  />
                ))}
                <i className="grid size-[30px] place-items-center rounded-full bg-brand text-[17px] font-bold not-italic text-ink ring-2 ring-white">
                  +
                </i>
              </span>
              <h4 className="mt-5 text-[17.5px] font-bold leading-[1.18] tracking-[-0.03em]">
                Tutors who’ve
                <br />
                hired before.
              </h4>
              <p className="mt-3 text-[13.5px] leading-[1.3] text-muted">
                Small batches,
                <br />
                real feedback.
              </p>
            </div>
          </div>
        </ParallaxItem>

        {/* spinning badge */}
        <ParallaxItem
          {...layer(-16, 0.5)}
          className="absolute left-[1265px] top-[15px] hidden lg:block"
        >
          <div className="orbit-badge relative size-[90px]">
            <svg
              viewBox="0 0 90 90"
              className="orbit-badge-text absolute inset-0"
            >
              <defs>
                <path
                  id="orbit-circ"
                  d="M45 45m-36 0a36 36 0 1 1 72 0a36 36 0 1 1 -72 0"
                />
              </defs>
              <text className="fill-ink text-[8.4px] font-bold tracking-[0.2em]">
                <textPath href="#orbit-circ" textLength="222">
                  PLACEMENT READY • EVERY WEEK —
                </textPath>
              </text>
            </svg>
            <svg
              viewBox="-15 -15 30 30"
              className="orbit-twinkle absolute left-[30.5px] top-[30.5px] size-[29px]"
            >
              <path d={STAR} className="fill-brand" />
            </svg>
          </div>
        </ParallaxItem>

        {/* corner notes */}
        <ParallaxItem
          {...layer(10, 0.3)}
          className="orbit-corner absolute left-[84px] top-[581px] hidden lg:block"
        >
          <span className="block h-0.5 w-[29px] rounded-full bg-line" />
          <p className="mt-3.5 text-[15.5px] leading-[1.26] text-muted">
            Trusted by {STATS.students.toLocaleString("en-IN")}+
            <br />
            students across India.
          </p>
          <span className="mt-5 flex">
            {[0, 1, 2, 3].map((i) => (
              <Image
                key={i}
                src={`${IMG}/learner-${i}.webp`}
                alt=""
                width={32}
                height={32}
                className="-mr-2 size-8 rounded-full ring-[2.5px] ring-app"
              />
            ))}
            <i className="grid size-8 place-items-center rounded-full bg-white text-[20px] font-light not-italic text-ink shadow-soft ring-[2.5px] ring-app">
              +
            </i>
          </span>
        </ParallaxItem>
        <ParallaxItem
          {...layer(10, 0.3)}
          className="orbit-corner absolute left-[1224px] top-[621px] hidden lg:block"
        >
          <svg
            viewBox="-15 -15 30 30"
            className="orbit-twinkle ml-[47px] size-[22px]"
          >
            <path d={STAR} className="fill-violet" />
          </svg>
          <p className="mt-4 flex gap-[18px] text-[16.2px] leading-[1.15] text-muted">
            <span className="mt-1.5 block h-0.5 w-7 shrink-0 rounded-full bg-line" />
            <span>
              Less cramming.
              <br />
              More offers.
            </span>
          </p>
        </ParallaxItem>
      </div>
    </div>
  );
}
