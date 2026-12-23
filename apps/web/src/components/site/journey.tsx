"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { Fragment, useRef, useState, type ReactNode } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { ButtonLink } from "../kit";

/* "How it works", told as a road through five floating island scenes.
   Tablet/desktop: pinned and scrolled sideways. Phones and reduced motion: stacked. */

type Tone = "brand" | "violet" | "mint" | "sky" | "blush";
type Stage = {
  tag: string;
  title: string;
  body: string;
  cta: { label: string; href: string };
  tone: Tone;
  /** wide 3D render in /public/journey/scene-N.webp (floor matches --color-app) */
  alt: string;
  Scene: () => ReactNode;
};

const STAGES: Stage[] = [
  {
    tag: "Foundations",
    title: "Start with the basics",
    body: "DSA, aptitude and core CS from zero. Short lessons and small wins every week.",
    cta: { label: "Explore courses", href: "/courses" },
    tone: "brand",
    alt: "A tutor points at an array on a whiteboard while three students work on laptops at a long table",
    Scene: Foundations,
  },
  {
    tag: "Live classes",
    title: "Learn live, on fixed days",
    body: "Same weekly days and time, a tutor who has hired before, and a doubt queue that actually moves.",
    cta: { label: "See start dates", href: "/courses?sort=start" },
    tone: "violet",
    alt: "Students on bean bags watch a tutor teaching live on a big screen, one raising a hand",
    Scene: LiveClass,
  },
  {
    tag: "Practice",
    title: "Practise a little, daily",
    body: "Daily problems, timed tests and a progress graph that shows exactly what to fix next.",
    cta: { label: "Watch a free demo", href: "/demo" },
    tone: "mint",
    alt: "A student cheers on top of a rising bar chart while two others solve problems on laptops",
    Scene: Practice,
  },
  {
    tag: "Mock interviews",
    title: "Rehearse the real thing",
    body: "Mock rounds with senior engineers, and honest written feedback after every single one.",
    cta: { label: "Meet the tutors", href: "/tutors" },
    tone: "sky",
    alt: "A senior engineer interviews a candidate at a small round table on a low stage",
    Scene: MockRound,
  },
  {
    tag: "Beyond",
    title: "Walk into your offer",
    body: "A verified certificate, a sharper resume and the confidence to pick the offer you want.",
    cta: { label: "Start your journey", href: "/courses" },
    tone: "blush",
    alt: "Three graduates walk down a path that splits towards three office buildings",
    Scene: Beyond,
  },
];

const LAST = STAGES.length - 1;
const DESK = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
const PHONE = "(max-width: 767px) and (prefers-reduced-motion: no-preference)";
const pad = (n: number) => String(n + 1).padStart(2, "0");

/* ═════════ SECTION ═════════ */
export function Journey() {
  const root = useRef<HTMLElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      const panels = gsap.utils.toArray<HTMLElement>("[data-panel]", el);
      const pop = {
        y: 40,
        scale: 0.5,
        autoAlpha: 0,
        transformOrigin: "50% 100%",
        duration: 0.8,
        ease: "back.out(1.8)",
        stagger: 0.06,
      };

      mm.add(DESK, () => {
        const view = el.querySelector<HTMLElement>("[data-view]")!;
        const track = el.querySelector<HTMLElement>("[data-track]")!;
        const dist = () => track.scrollWidth - view.clientWidth;

        const slide = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: el.querySelector("[data-pin]"),
            pin: true,
            start: "top top",
            end: () => `+=${dist() * 1.2}`,
            scrub: 0.8,
            invalidateOnRefresh: true,
            snap: {
              snapTo: 1 / LAST,
              directional: false,
              duration: { min: 0.25, max: 0.7 },
              delay: 0.08,
              ease: "power2.inOut",
            },
            onUpdate: (self) => {
              setActive(Math.round(self.progress * LAST));
              if (bar.current)
                bar.current.style.transform = `scaleX(${self.progress})`;
            },
          },
        });
        slide.to(track, { x: () => -dist() }, 0);
        // clay path fills up to the centre of the view (clip, so the stripes never stretch)
        const fillTo = (px: number) =>
          `inset(-14px ${Math.max(0, 100 - (px / track.scrollWidth) * 100)}% -14px -14px round 999px)`;
        slide.fromTo(
          el.querySelector("[data-fill]"),
          { clipPath: () => fillTo(view.clientWidth / 2) },
          { clipPath: () => fillTo(view.clientWidth / 2 + dist()) },
          0,
        );
        trigger.current = slide.scrollTrigger ?? null;

        panels.forEach((panel, i) => {
          const inView =
            i === 0
              ? { trigger: el, start: "top 55%" }
              : {
                  trigger: panel,
                  containerAnimation: slide,
                  start: "left 80%",
                };
          gsap.from(panel.querySelectorAll("[data-pop]"), {
            ...pop,
            delay: 0.35,
            scrollTrigger: {
              ...inView,
              toggleActions: "play none none reverse",
            },
          });
          gsap.from(panel.querySelector("[data-scene]"), {
            y: 70,
            scale: 0.88,
            autoAlpha: 0,
            duration: 1.1,
            ease: "expo.out",
            scrollTrigger: {
              ...inView,
              toggleActions: "play none none reverse",
            },
          });
          // the camera glides: scenes ease from slightly close to slightly far, cards drift at their own depth
          gsap.fromTo(
            panel.querySelector("[data-island]"),
            { scale: 1.08 },
            {
              scale: 0.96,
              ease: "none",
              scrollTrigger: {
                trigger: panel,
                containerAnimation: slide,
                start: "left right",
                end: "right left",
                scrub: true,
              },
            },
          );
          panel
            .querySelectorAll<SVGElement | HTMLElement>("[data-depth]")
            .forEach((layer) => {
              const d = Number(layer.dataset.depth);
              gsap.fromTo(
                layer,
                { x: d },
                {
                  x: -d,
                  ease: "none",
                  scrollTrigger: {
                    trigger: panel,
                    containerAnimation: slide,
                    start: "left right",
                    end: "right left",
                    scrub: true,
                  },
                },
              );
            });
        });
        return () => {
          trigger.current = null;
        };
      });

      mm.add(PHONE, () => {
        panels.forEach((panel) => {
          gsap.from(panel.querySelectorAll("[data-pop]"), {
            ...pop,
            scrollTrigger: { trigger: panel, start: "top 70%", once: true },
          });
          gsap.from(panel.querySelector("[data-island]"), {
            y: 40,
            autoAlpha: 0,
            duration: 1,
            scrollTrigger: { trigger: panel, start: "top 85%", once: true },
          });
        });
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  const goTo = (i: number) => {
    const st = trigger.current;
    if (st)
      window.scrollTo({
        top: st.start + ((st.end - st.start) * i) / LAST,
        behavior: "smooth",
      });
  };

  const stage = STAGES[active];

  return (
    <section
      ref={root}
      aria-labelledby="how-title"
      className="relative bg-[linear-gradient(180deg,transparent,var(--color-app)_96px,var(--color-app)_calc(100%-96px),transparent)] py-12 md:bg-none md:py-0"
    >
      <Defs />
      <div
        data-pin
        className="md:flex md:h-svh md:min-h-[620px] md:flex-col md:bg-[linear-gradient(180deg,transparent,var(--color-app)_34%)] md:pb-5 md:pt-24"
      >
        <div className="relative isolate flex w-full flex-col overflow-hidden text-ink md:min-h-0 md:flex-1">
          <div className="relative z-20 mx-auto flex w-full max-w-[1400px] flex-wrap items-center gap-x-3 gap-y-1 px-6 pt-2 md:px-10 md:pt-4 lg:px-14">
            <h2
              id="how-title"
              className="text-sm font-bold uppercase tracking-[0.2em] text-muted"
            >
              How it works
            </h2>
            <span aria-hidden className="h-px w-8 bg-ink/20" />
            <p className="font-hand text-2xl leading-none text-brand-deep">
              it’s simple, promise
            </p>
          </div>

          {/* shared copy, swaps per stage while pinned */}
          <div
            className="relative z-20 hidden px-10 pt-4 md:motion-safe:block lg:px-14"
            aria-live="polite"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={stage.tag}
                initial={{ y: 28, opacity: 0, filter: "blur(10px)" }}
                animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                exit={{ y: -18, opacity: 0, filter: "blur(8px)" }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-start justify-between gap-8"
              >
                <StageCopy stage={stage} index={active} big />
              </motion.div>
            </AnimatePresence>
          </div>

          <div
            data-view
            className="relative z-10 md:min-h-0 md:flex-1 md:[container-type:inline-size] md:motion-safe:overflow-hidden md:motion-safe:[mask-image:linear-gradient(90deg,transparent,black_7%,black_93%,transparent)] md:motion-reduce:snap-x md:motion-reduce:snap-mandatory md:motion-reduce:overflow-x-auto"
          >
            <div
              data-track
              className="relative will-change-transform md:h-full md:w-max"
            >
              <ol className="relative flex flex-col gap-12 md:h-full md:flex-row md:gap-0 md:px-[7cqw]">
                {STAGES.map((s, i) => (
                  <Panel
                    key={s.tag}
                    stage={s}
                    index={i}
                    active={i === active}
                  />
                ))}
              </ol>
              <Timeline active={active} />
            </div>
          </div>

          {/* progress rail */}
          <nav
            aria-label="Journey stages"
            className="relative z-20 hidden justify-center px-6 pb-6 pt-2 md:motion-safe:flex"
          >
            <div className="relative flex items-center gap-1 overflow-hidden rounded-pill bg-ink p-1.5 shadow-[0_18px_40px_-18px_rgb(43_45_51/0.7)]">
              <span
                ref={bar}
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-brand"
              />
              {STAGES.map((s, i) => (
                <button
                  key={s.tag}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={i === active ? "step" : undefined}
                  className={`relative flex min-h-11 items-center gap-2 rounded-pill px-3 text-sm font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand lg:px-4 ${
                    i === active ? "text-ink" : "text-white/65 hover:text-white"
                  }`}
                >
                  {i === active && (
                    <motion.span
                      layoutId="journey-pill"
                      className="absolute inset-0 rounded-pill bg-brand"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                    />
                  )}
                  <span className="relative tabular-nums">{pad(i)}</span>
                  <span className="relative hidden lg:inline">{s.tag}</span>
                </button>
              ))}
            </div>
          </nav>
        </div>
      </div>
    </section>
  );
}

function StageCopy({
  stage,
  index,
  big,
}: {
  stage: Stage;
  index: number;
  big?: boolean;
}) {
  const last = index === LAST;
  return (
    <>
      <div className="min-w-0">
        <p className="inline-flex items-center gap-2 rounded-pill border-[1.5px] border-white bg-white/70 py-1 pl-1 pr-3 text-xs font-bold text-ink shadow-soft backdrop-blur">
          <span className="grid h-6 min-w-6 place-items-center rounded-pill bg-ink px-1.5 text-[11px] text-brand tabular-nums">
            {pad(index)}
          </span>
          {stage.tag}
        </p>
        <h3
          className={`mt-3 font-extrabold leading-[1.02] tracking-[-0.04em] ${big ? "text-[clamp(2rem,0.8rem+2.8vw,3.6rem)]" : "text-[clamp(1.7rem,1.2rem+2vw,2.4rem)]"}`}
        >
          {stage.title}
        </h3>
      </div>
      <div className={big ? "max-w-sm shrink-0 pt-1" : "mt-3"}>
        <p className="text-[15px] leading-relaxed text-ink/70 lg:text-base">
          {stage.body}
        </p>
        <div className="mt-4">
          <ButtonLink
            href={stage.cta.href}
            variant={last ? "primary" : "ghost"}
            arrow
          >
            {stage.cta.label}
          </ButtonLink>
        </div>
      </div>
    </>
  );
}

function Panel({
  stage,
  index,
  active,
}: {
  stage: Stage;
  index: number;
  active: boolean;
}) {
  const { Scene } = stage;
  return (
    <li
      data-panel
      aria-label={`Stage ${index + 1}: ${stage.tag}`}
      className="relative flex flex-col md:h-full md:w-[86cqw] md:shrink-0 md:snap-center"
    >
      <div className="relative z-20 px-6 md:px-10 md:pt-4 md:motion-safe:hidden">
        <StageCopy stage={stage} index={index} />
      </div>

      <div className="relative z-10 flex justify-center px-2 pt-4 [container-type:inline-size] md:min-h-0 md:flex-1 md:items-end md:px-0 md:pb-[9%] md:pt-0 md:[container-type:size]">
        <div data-island className="w-full md:w-[min(100cqw,236cqh)]">
          <div className="relative aspect-[16/10] md:aspect-[33/14]">
            <div
              data-scene
              className="absolute inset-0 [mask-composite:intersect] [mask-image:linear-gradient(90deg,transparent,black_9%,black_91%,transparent),linear-gradient(transparent,black_16%)]"
            >
              <Image
                src={`/journey/scene-${index + 1}.webp`}
                alt={stage.alt}
                fill
                sizes="(min-width: 768px) 86vw, 100vw"
                className="object-cover"
              />
            </div>
            <svg
              aria-hidden
              viewBox="0 0 940 400"
              className={`absolute inset-0 hidden h-full w-full overflow-visible font-sans transition-opacity duration-500 md:block ${active ? "" : "md:motion-safe:opacity-0"}`}
            >
              <Scene />
            </svg>
          </div>
        </div>
      </div>
    </li>
  );
}

/* Clay path along the bottom of the desktop track: a pressed groove, a puffy
   striped fill scrubbed by GSAP and a clay button per stage. */
const deep = (tone: string, pct = 55) =>
  `color-mix(in oklab, var(--color-${tone}) ${pct}%, var(--color-ink))`;

function Timeline({ active }: { active: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-[4%] z-10 hidden md:block"
    >
      <div className="absolute inset-x-0 h-[18px] -translate-y-1/2 rounded-pill bg-[color-mix(in_oklab,var(--color-line)_75%,var(--color-app))] shadow-[inset_2px_4px_7px_color-mix(in_oklab,var(--color-brand-deep)_24%,transparent),inset_-2px_-3px_6px_white,0_1px_0_white]">
        <div
          data-fill
          className="absolute inset-[3px] overflow-hidden rounded-pill shadow-[inset_0_3px_3px_rgb(255_255_255/0.55),inset_0_-3px_4px_color-mix(in_oklab,var(--color-brand-deep)_55%,transparent),0_6px_12px_-4px_color-mix(in_oklab,var(--color-brand-deep)_70%,transparent)] motion-reduce:hidden"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in oklab, var(--color-brand) 70%, white), var(--color-brand) 55%, color-mix(in oklab, var(--color-brand) 75%, var(--color-brand-deep)))",
          }}
        >
          <div className="j-flow absolute inset-0 opacity-60 [background:repeating-linear-gradient(-55deg,rgb(255_255_255/0.32)_0_7px,transparent_7px_16px)]" />
        </div>
      </div>
      {STAGES.map((s, i) => {
        const on = i <= active;
        const tone = on ? s.tone : "line";
        return (
          <span
            key={s.tag}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `calc(7cqw + 86cqw * ${i + 0.5})` }}
          >
            {i === active && (
              <span
                className="j-halo absolute inset-0 rounded-full"
                style={{ background: `var(--color-${s.tone})` }}
              />
            )}
            <motion.span
              animate={{
                scale: i === active ? 1.3 : 1,
                y: i === active ? -2 : 0,
              }}
              transition={{ type: "spring", stiffness: 420, damping: 14 }}
              className={`relative grid size-9 place-items-center rounded-full text-[11px] font-extrabold tabular-nums transition-[background,color,box-shadow] duration-500 ${
                on ? "text-ink" : "text-muted"
              }`}
              style={{
                background: on ? `var(--color-${s.tone})` : "var(--color-app)",
                boxShadow: `inset 0 3px 4px rgb(255 255 255 / 0.75), inset 0 -4px 6px ${deep(tone, on ? 70 : 88)}, 0 10px 16px -8px ${deep(tone, on ? 60 : 70)}`,
              }}
            >
              {pad(i)}
            </motion.span>
          </span>
        );
      })}
    </div>
  );
}

/* ═════════ SHARED SVG PAINT ═════════ */
const PAINTS = [
  "brand",
  "violet",
  "mint",
  "butter",
  "blush",
  "sky",
  "ink",
  "ink-2",
  "line",
  "white",
  "brand-deep",
  "violet-deep",

  "live",
  "success",
] as const;
type Paint = (typeof PAINTS)[number];
const col = (t: Paint) => (t === "white" ? "white" : `var(--color-${t})`);
const mix = (t: Paint, with_: "white" | "black", p: number) =>
  `color-mix(in oklab, ${col(t)}, ${with_} ${p}%)`;
const stop = (offset: number, color: string) => (
  <stop offset={offset} style={{ stopColor: color }} />
);
/** fills: ball (round shading), v (lit from top), l (light face), d (shadow face) */
const f = (t: Paint, kind: "ball" | "v" | "l" | "d" = "v") =>
  `url(#j-${t}-${kind})`;

/** Gradients live once in the section, so every scene can use them. */
function Defs() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <defs>
        {PAINTS.map((t) => (
          <Fragment key={t}>
            <radialGradient id={`j-${t}-ball`} cx="35%" cy="30%" r="75%">
              {stop(0, mix(t, "white", 50))}
              {stop(0.55, col(t))}
              {stop(1, mix(t, "black", 22))}
            </radialGradient>
            <linearGradient id={`j-${t}-v`} x1="0" y1="0" x2="0" y2="1">
              {stop(0, mix(t, "white", 32))}
              {stop(1, mix(t, "black", 10))}
            </linearGradient>
            <linearGradient id={`j-${t}-l`} x1="0" y1="0" x2="1" y2="1">
              {stop(0, mix(t, "white", 60))}
              {stop(1, mix(t, "white", 25))}
            </linearGradient>
            <linearGradient id={`j-${t}-d`} x1="0" y1="0" x2="0" y2="1">
              {stop(0, mix(t, "black", 16))}
              {stop(1, mix(t, "black", 42))}
            </linearGradient>
          </Fragment>
        ))}
        <filter id="j-blur" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
        <filter id="j-soft" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow
            dx="0"
            dy="6"
            stdDeviation="6"
            floodColor="black"
            floodOpacity="0.28"
          />
        </filter>
      </defs>
    </svg>
  );
}

/* ═════════ SCENE KIT ═════════ */
function Pop({ depth, children }: { depth?: number; children: ReactNode }) {
  return (
    <g data-depth={depth}>
      <g data-pop>{children}</g>
    </g>
  );
}

function Card({
  x,
  y,
  w,
  h,
  rot = 0,
  tone = "white",
  depth,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  rot?: number;
  tone?: Paint;
  depth?: number;
  children: ReactNode;
}) {
  return (
    <Pop depth={depth}>
      <g
        transform={`translate(${x} ${y}) rotate(${rot})`}
        filter="url(#j-soft)"
      >
        <rect width={w} height={h} rx="16" fill={f(tone, "l")} />
        <rect
          width={w}
          height={h}
          rx="16"
          fill="none"
          stroke="white"
          strokeOpacity="0.7"
          strokeWidth="1.5"
        />
        {children}
      </g>
    </Pop>
  );
}

function Bubble({
  x,
  y,
  lines,
  tone = "white",
  tail = "left",
  depth,
}: {
  x: number;
  y: number;
  lines: string[];
  tone?: Paint;
  tail?: "left" | "right";
  depth?: number;
}) {
  const w = Math.max(...lines.map((l) => l.length)) * 7.4 + 28;
  const h = lines.length * 18 + 18;
  const tx = tail === "left" ? 22 : w - 22;
  const dark = tone === "brand-deep";
  return (
    <Pop depth={depth}>
      <g transform={`translate(${x} ${y})`} filter="url(#j-soft)">
        <path
          d={`M${tx - 8} ${h - 2} L${tx + (tail === "left" ? -6 : 6)} ${h + 12} L${tx + 8} ${h - 2} Z`}
          fill={col(tone)}
        />
        <rect width={w} height={h} rx="16" fill={col(tone)} />
        {lines.map((l, i) => (
          <text
            key={l}
            x="14"
            y={27 + i * 18}
            fontSize="13.5"
            fontWeight="700"
            fill={dark ? "white" : "var(--color-ink)"}
          >
            {l}
          </text>
        ))}
      </g>
    </Pop>
  );
}

function Spark({
  x,
  y,
  s = 1,
  tone = "butter",
  delay = 0,
}: {
  x: number;
  y: number;
  s?: number;
  tone?: Paint;
  delay?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        className="animate-twinkle"
        style={{ animationDelay: `${delay}s` }}
        d="M0 -12 C1 -4 4 -1 12 0 C4 1 1 4 0 12 C-1 4 -4 1 -12 0 C-4 -1 -1 -4 0 -12 Z"
        fill={col(tone)}
      />
    </g>
  );
}

const small = {
  fontSize: 10,
  fontWeight: 800,
  letterSpacing: 1.2,
  fill: "var(--color-muted)",
} as const;

/* ═════════ OVERLAYS (viewBox 940 × 400, over the wide render) ═════════ */
function Foundations() {
  return (
    <>
      <Spark x={330} y={40} s={1.1} />
      <Spark x={880} y={60} tone="brand" delay={0.6} />
      <Card x={14} y={36} w={136} h={64} rot={-4} depth={40}>
        <text x="14" y="26" {...small}>
          WEEK 1
        </text>
        <text
          x="14"
          y="48"
          fontSize="14"
          fontWeight="800"
          fill="var(--color-ink)"
        >
          Arrays & strings
        </text>
      </Card>
      <Card x={740} y={40} w={156} h={56} rot={5} tone="butter" depth={-40}>
        <text
          x="78"
          y="35"
          textAnchor="middle"
          fontSize="20"
          className="font-hand"
          fill="var(--color-ink)"
        >
          learn · try · repeat
        </text>
      </Card>
    </>
  );
}

function LiveClass() {
  return (
    <>
      <Spark x={60} y={40} />
      <Spark x={880} y={50} tone="brand" delay={0.8} />
      <Pop>
        <rect
          x="392"
          y="74"
          width="52"
          height="20"
          rx="10"
          fill="var(--color-live)"
        />
        <circle cx="404" cy="84" r="3.2" fill="white" className="j-pulse" />
        <circle cx="404" cy="84" r="3.2" fill="white" />
        <text
          x="412"
          y="88"
          fontSize="10.5"
          fontWeight="800"
          fill="white"
          letterSpacing="1"
        >
          LIVE
        </text>
      </Pop>
      <Bubble x={606} y={70} lines={["Why n − 1 here?"]} depth={-36} />
      <Bubble
        x={214}
        y={104}
        lines={["Hand raised ✋"]}
        tone="butter"
        tail="right"
        depth={24}
      />
      <Card x={10} y={200} w={112} h={88} rot={-6} depth={40}>
        <text x="14" y="24" {...small}>
          EVERY WEEK
        </text>
        {["T", "T", "S"].map((d, i) => (
          <g key={i}>
            <circle
              cx={28 + i * 28}
              cy="46"
              r="12"
              fill={f("violet", "ball")}
            />
            <text
              x={28 + i * 28}
              y="50.5"
              textAnchor="middle"
              fontSize="12"
              fontWeight="800"
              fill="white"
            >
              {d}
            </text>
          </g>
        ))}
        <text
          x="14"
          y="77"
          fontSize="13"
          fontWeight="800"
          fill="var(--color-ink)"
        >
          7:30 PM IST
        </text>
      </Card>
    </>
  );
}

function Practice() {
  const todo: [string, boolean][] = [
    ["Two pointers", true],
    ["Sliding window", true],
    ["Graphs · BFS", false],
  ];
  return (
    <>
      <Spark x={620} y={30} />
      <Spark x={60} y={300} tone="brand" delay={0.9} />
      <Card x={14} y={24} w={170} h={108} rot={-3} depth={36}>
        <text x="14" y="24" {...small}>
          TODAY’S PROBLEMS
        </text>
        {todo.map(([t, done], i) => (
          <g key={t} transform={`translate(14 ${38 + i * 22})`}>
            <circle
              cx="7"
              cy="7"
              r="7"
              fill={done ? "var(--color-success)" : "white"}
              stroke="var(--color-ink)"
              strokeWidth="1.2"
            />
            {done && (
              <path
                d="M3.8 7.2 l2.2 2.2 4.2 -4.6"
                fill="none"
                stroke="white"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            <text
              x="22"
              y="11.5"
              fontSize="12"
              fontWeight="700"
              fill="var(--color-ink)"
              opacity={done ? 1 : 0.7}
            >
              {t}
            </text>
          </g>
        ))}
      </Card>
      <Card x={766} y={200} w={140} h={70} rot={4} depth={-30}>
        <text x="14" y="26" {...small}>
          TIMED TEST 4
        </text>
        <text
          x="14"
          y="52"
          fontSize="22"
          fontWeight="800"
          fill="var(--color-ink)"
        >
          82%
        </text>
        <text
          x="66"
          y="52"
          fontSize="11"
          fontWeight="700"
          fill="var(--color-success)"
        >
          ▲ 14 pts
        </text>
      </Card>
      <Pop depth={-40}>
        <g filter="url(#j-soft)">
          <circle cx="850" cy="96" r="40" fill={f("butter", "ball")} />
        </g>
        <text
          x="850"
          y="98"
          textAnchor="middle"
          fontSize="26"
          fontWeight="800"
          fill="var(--color-ink)"
        >
          12
        </text>
        <text
          x="850"
          y="114"
          textAnchor="middle"
          fontSize="10"
          fontWeight="800"
          fill="var(--color-ink)"
        >
          day streak
        </text>
      </Pop>
    </>
  );
}

function MockRound() {
  return (
    <>
      <Spark x={560} y={24} />
      <Spark x={900} y={300} tone="brand" delay={0.7} />
      <Bubble
        x={176}
        y={52}
        lines={["Walk me through", "your approach."]}
        tail="right"
        depth={30}
      />
      <Bubble
        x={640}
        y={40}
        lines={["Brute force first,", "then a hash map."]}
        tone="brand-deep"
        depth={-30}
      />
      <Card x={16} y={210} w={150} h={84} rot={-4} depth={44}>
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            transform={`translate(${22 + i * 20} 22)`}
            d="M0 -8 L2.4 -2.6 8 -2.4 3.6 1.2 5 7 0 3.8 -5 7 -3.6 1.2 -8 -2.4 -2.4 -2.6 Z"
            fill="var(--color-warning)"
          />
        ))}
        <text
          x="14"
          y="52"
          fontSize="13"
          fontWeight="800"
          fill="var(--color-ink)"
        >
          Clear thinking
        </text>
        <text
          x="14"
          y="70"
          fontSize="15"
          className="font-hand"
          fill="var(--color-violet-deep)"
        >
          mention edge cases!
        </text>
      </Card>
    </>
  );
}

function Beyond() {
  return (
    <>
      <Spark x={120} y={50} s={1.3} />
      <Spark x={860} y={60} tone="brand" delay={0.5} />
      <Card x={744} y={150} w={160} h={86} rot={6} depth={-44}>
        <text x="14" y="24" {...small}>
          OFFER LETTER
        </text>
        <text
          x="14"
          y="46"
          fontSize="15"
          fontWeight="800"
          fill="var(--color-ink)"
        >
          SDE 1 · ₹18 LPA
        </text>
        <rect
          x="14"
          y="56"
          width="80"
          height="20"
          rx="10"
          fill="var(--color-success)"
          opacity="0.25"
        />
        <text
          x="24"
          y="70"
          fontSize="11"
          fontWeight="800"
          fill="var(--color-ink)"
        >
          ✓ Accepted
        </text>
      </Card>
      <Card x={40} y={190} w={128} h={62} rot={-6} tone="butter" depth={40}>
        <text
          x="14"
          y="28"
          fontSize="14"
          fontWeight="800"
          fill="var(--color-ink)"
        >
          Certificate
        </text>
        <text
          x="14"
          y="46"
          fontSize="11"
          fontWeight="700"
          fill="var(--color-ink)"
          opacity="0.7"
        >
          Verified · shareable
        </text>
      </Card>
    </>
  );
}
