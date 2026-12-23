"use client";

import { motion, useInView } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { monthly, weekDays } from "@/lib/data";
import { gsap, splitChars, useAnim } from "@/lib/gsap";
import { DotsIcon } from "./icons";
import { Glint, Trophy } from "./illustrations";
import { burstConfetti, Counter, Magnetic, ParallaxLayer, ParallaxStage, RollingDigits } from "./motion";
import { ArrowButton, AvatarStack, LiveBadge } from "./ui";

/* ───────── Next live class hero with countdown ───────── */
const START_IN_MS = 8 * 60 * 1000 + 42 * 1000; // mock: class starts in ~9 min
const JOIN_WINDOW_MS = 10 * 60 * 1000;

function useCountdown() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const target = Date.now() + START_IN_MS;
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  return left;
}

const pad = (n: number) => String(n).padStart(2, "0");
const AGENDA = ["0/1 knapsack", "Unbounded knapsack", "Subset sum"];

export function NextClassHero() {
  const left = useCountdown();
  const live = left === 0;
  const canJoin = left !== null && left <= JOIN_WINDOW_MS;
  const mins = left === null ? "00" : pad(Math.floor(left / 60000));
  const secs = left === null ? "00" : pad(Math.floor((left % 60000) / 1000));
  const ref = useRef<HTMLElement>(null);

  // GSAP intro: card unmasks, title letters cascade, trophy drops with a bounce, stars pop
  useAnim(ref, (el) => {
    gsap.set(el, { autoAlpha: 1 });
    const q = gsap.utils.selector(el);
    const title = splitChars(q("[data-h='title']"));
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.fromTo(
      el,
      { clipPath: "inset(18% 12% 18% 12% round 120px)", scale: 0.92 },
      { clipPath: "inset(0% 0% 0% 0% round 36px)", scale: 1, duration: 1.3, ease: "expo.inOut", clearProps: "clipPath,transform" },
    )
      .from(title.chars, { yPercent: 130, rotate: 14, duration: 1.1, stagger: 0.025 }, "-=0.55")
      .from(q("[data-h='trophy']"), { y: -260, rotate: -50, scale: 0.4, duration: 1.6, ease: "elastic.out(1, 0.55)" }, "-=1.1")
      .from(q("[data-h='pop']"), { scale: 0, rotate: -180, duration: 0.8, stagger: 0.08, ease: "back.out(2.4)" }, "-=1.2")
      .from(q("[data-h='fade']"), { y: 26, autoAlpha: 0, duration: 0.9, stagger: 0.09 }, "-=1.1");

    // trophy drifts up as you scroll past the card
    gsap.to(q("[data-h='trophy-scroll']"), {
      y: -50,
      rotate: 8,
      ease: "none",
      scrollTrigger: { trigger: el, start: "top top+=80", end: "bottom top", scrub: 0.6 },
    });
  });

  return (
    <ParallaxStage className="h-full">
      <section
        ref={ref}
        data-anim
        aria-labelledby="next-class"
        className="glow-border group relative isolate flex h-full flex-col overflow-hidden rounded-[32px] border-[1.5px] border-violet-deep bg-[linear-gradient(140deg,var(--color-violet)_0%,var(--color-violet)_55%,var(--color-violet-deep)_130%)] p-5 text-white shadow-[0_8px_0_0_var(--color-violet-deep),0_24px_50px_-24px_rgb(92_96_196/0.55)] sm:p-7"
      >
        {/* depth: inner lights + doodles */}
        <motion.span
          aria-hidden
          className="absolute -left-20 -top-24 -z-10 h-72 w-72 rounded-full bg-white/25 blur-3xl"
          animate={{ scale: [1, 1.2, 1], opacity: [0.8, 1, 0.8] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
        <span aria-hidden className="absolute -bottom-24 right-10 -z-10 h-64 w-64 rounded-full bg-blush/40 blur-3xl" />
        <ParallaxLayer depth={-10} className="absolute -left-6 -top-10 -z-10 w-80">
          <svg viewBox="0 0 300 200" className="w-full fill-none stroke-white/20">
            <path d="M10 120c40-60 90-80 150-60s100 0 130-40" strokeWidth="2" strokeDasharray="6 8" />
          </svg>
        </ParallaxLayer>
        <ParallaxLayer depth={22} className="absolute right-[42%] top-6 hidden w-5 sm:block">
          <span data-h="pop" className="block">
            <Glint className="w-5" color="white" delay={200} />
          </span>
        </ParallaxLayer>
        <ParallaxLayer depth={30} className="absolute right-8 top-6 w-7">
          <span data-h="pop" className="block">
            <Glint className="w-7" delay={600} />
          </span>
        </ParallaxLayer>
        <ParallaxLayer depth={18} className="absolute bottom-10 right-[38%] w-4">
          <span data-h="pop" className="block">
            <Glint className="w-4" color="white" delay={1200} />
          </span>
        </ParallaxLayer>
        <ParallaxLayer depth={16} className="pointer-events-none absolute -right-6 bottom-3 -z-10 w-[38%] max-w-[190px] sm:right-6">
          <div data-h="trophy-scroll">
            <div data-h="trophy">
              <Trophy className="animate-float w-full drop-shadow-[0_24px_24px_rgb(43_45_51/0.25)] [--r:-8deg]" />
            </div>
          </div>
        </ParallaxLayer>

        <div data-h="fade" className="flex flex-wrap items-center gap-2">
          {live ? (
            <LiveBadge />
          ) : (
            <span className="shine rounded-pill bg-white/20 px-3 py-1 text-xs font-bold tracking-wide backdrop-blur">NEXT LIVE CLASS</span>
          )}
          <span className="text-xs font-semibold text-white/85">Today · 7:00 PM</span>
        </div>

        <h2 id="next-class" data-h="title" className="mt-3 max-w-[11ch] text-[clamp(1.75rem,1.3rem+1.6vw,2.6rem)] leading-[1.02] font-extrabold tracking-[-0.035em]">
          Dynamic programming
        </h2>
        <p data-h="fade" className="mt-2 max-w-[62%] text-sm leading-relaxed text-white/90 sm:max-w-[34ch]">
          Knapsack patterns with <span className="font-bold text-butter">Neha Kapoor</span>. Bring a notebook!
        </p>

        <ul data-h="fade" aria-label="Today's agenda" className="mt-4 flex max-w-[62%] flex-wrap gap-1.5">
          {AGENDA.map((topic, i) => (
            <motion.li
              key={topic}
              whileHover={{ y: -3, backgroundColor: "rgb(255 255 255 / 0.3)" }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              className="flex items-center gap-1.5 rounded-pill border border-white/25 bg-white/15 py-1 pl-1 pr-2.5 text-[11px] font-semibold backdrop-blur"
            >
              <span className="grid h-4 w-4 place-items-center rounded-full bg-white text-[9px] font-extrabold text-violet-deep">{i + 1}</span>
              {topic}
            </motion.li>
          ))}
        </ul>

        <div data-h="fade" className="mt-4 flex items-center gap-2 text-xs font-semibold">
          <AvatarStack seeds={[7, 3, 10]} size={26} />
          <span className="flex items-center gap-2 text-white/90">
            <span className="eq inline-flex items-end gap-[2px] text-butter" aria-hidden>
              <span />
              <span />
              <span />
            </span>
            <span>
              38 <span className="hidden min-[480px]:inline">classmates </span>waiting
            </span>
          </span>
        </div>

        <div data-h="fade" className="mt-auto flex flex-wrap items-center gap-4 pt-5">
          <Magnetic>
            <ArrowButton
              href="/dashboard/live/c1"
              label={canJoin ? "Join live class" : "Join opens 10 minutes before"}
              size={58}
              disabled={!canJoin}
              pulse={canJoin}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                burstConfetti(r.left + r.width / 2, r.top + r.height / 2);
              }}
            />
          </Magnetic>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80">{live ? "Class is live" : "Starts in"}</p>
            <p className="text-[1.65rem] font-extrabold leading-none tracking-tight">{live ? "Join now" : <RollingDigits value={`${mins}:${secs}`} />}</p>
            <p className="sr-only">{live ? "The class is live now." : `Class starts in about ${Number(mins) + 1} minutes.`}</p>
          </div>
        </div>
      </section>
    </ParallaxStage>
  );
}

/* ───────── Stat card (Lessons / Hours / …) ───────── */
const TONES = {
  brand: {
    glow: "bg-brand/35",
    ring: "hover:border-brand/60",
    solid: "var(--color-brand-deep)",
    soft: "var(--color-brand)",
    bar: "bg-brand",
    barSoft: "bg-brand-soft group-hover/bar:bg-brand/70",
  },
  violet: {
    glow: "bg-violet/35",
    ring: "hover:border-violet/60",
    solid: "var(--color-violet-deep)",
    soft: "var(--color-violet)",
    bar: "bg-violet",
    barSoft: "bg-violet-soft group-hover/bar:bg-violet/70",
  },
} as const;

type StatTone = keyof typeof TONES;

/* Seven springy pill bars; today is solid, hover shows the value. */
function MiniBars({ series, tone, labels }: { series: number[]; tone: StatTone; labels: string[] }) {
  const t = TONES[tone];
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const max = Math.max(...series);
  return (
    <div ref={ref} className="flex h-12 items-end gap-1" aria-hidden>
      {series.map((v, i) => {
        const today = i === series.length - 1;
        return (
          <div key={i} className="group/bar flex h-full flex-1 flex-col items-center justify-end gap-1">
            <motion.div
              className={`relative w-full max-w-3 rounded-pill ${today ? t.bar : t.barSoft} transition-colors duration-300`}
              initial={{ height: 6 }}
              animate={{ height: inView ? `${Math.max(14, (v / max) * 100)}%` : 6 }}
              whileHover={{ scaleX: 1.25 }}
              transition={{ type: "spring", stiffness: 170, damping: 14, delay: inView ? 0.5 + i * 0.06 : 0 }}
            >
              <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white opacity-0 transition-opacity duration-200 group-hover/bar:opacity-100">
                {v}
              </span>
            </motion.div>
            <span className={`text-[9px] font-semibold leading-none ${today ? "text-ink" : "text-muted"}`}>{labels[i]}</span>
          </div>
        );
      })}
    </div>
  );
}

/* Smooth gradient area chart with a glowing end point. */
function MiniArea({ series, tone, id }: { series: number[]; tone: StatTone; id: string }) {
  const t = TONES[tone];
  const ref = useRef<HTMLDivElement>(null);
  const W = 200;
  const H = 64;
  const max = Math.max(...series);
  const min = Math.min(...series);
  const pts = series.map((v, i) => [(i / (series.length - 1)) * W, H - 8 - ((v - min) / (max - min || 1)) * (H - 20)] as const);
  // Catmull-Rom → cubic Bézier for a soft curve
  const line = pts.reduce((d, [x, y], i, a) => {
    if (!i) return `M${x},${y}`;
    const [x0, y0] = a[i - 2] ?? a[i - 1];
    const [x1, y1] = a[i - 1];
    const [x3, y3] = a[i + 1] ?? [x, y];
    return `${d} C${x1 + (x - x0) / 6},${y1 + (y - y0) / 6} ${x - (x3 - x1) / 6},${y - (y3 - y1) / 6} ${x},${y}`;
  }, "");
  const [ex, ey] = pts[pts.length - 1];

  useAnim(ref, (el) => {
    gsap.set(el, { autoAlpha: 1 });
    const st = { trigger: el, start: "top 95%", once: true };
    gsap.fromTo(el.querySelector("[data-line]"), { drawSVG: "0% 0%" }, { drawSVG: "0% 100%", duration: 1.6, ease: "power2.inOut", delay: 0.5, scrollTrigger: st });
    gsap.from(el.querySelector("[data-area]"), { autoAlpha: 0, y: 12, duration: 1.2, delay: 1, scrollTrigger: st });
    gsap.from(el.querySelector("[data-dot]"), { scale: 0, duration: 0.6, ease: "back.out(3)", delay: 1.9, scrollTrigger: st });
  });

  return (
    <div ref={ref} data-anim className="relative h-12 w-full" aria-hidden>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`area-${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={t.soft} stopOpacity="0.45" />
            <stop offset="1" stopColor={t.soft} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path data-area d={`${line} L${W},${H} L0,${H} Z`} fill={`url(#area-${id})`} />
        <path data-line d={line} fill="none" stroke={t.solid} strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span data-dot className="absolute -ml-[7px] -mt-[7px] block h-3.5 w-3.5" style={{ left: `${(ex / W) * 100}%`, top: `${(ey / H) * 100}%` }}>
        <motion.span
          className="absolute inset-0 rounded-full"
          style={{ background: t.soft }}
          animate={{ scale: [1, 2.6], opacity: [0.5, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
        />
        <span className="absolute inset-0 rounded-full border-[2.5px] bg-white" style={{ borderColor: t.solid }} />
      </span>
    </div>
  );
}

export function StatTile({
  label,
  caption,
  value,
  unit,
  tone,
  trend,
  goal,
  chart,
  series,
  labels = weekDays,
}: {
  label: string;
  caption: string;
  value: number;
  unit?: string;
  tone: StatTone;
  trend?: string;
  goal?: number;
  chart: "bars" | "area";
  series: number[];
  labels?: string[];
}) {
  const t = TONES[tone];
  const id = useId();
  const pct = goal ? Math.min(100, Math.round((value / goal) * 100)) : 0;
  return (
    <motion.div
      initial="rest"
      animate="rest"
      whileHover="hover"
      variants={{ rest: { y: 0 }, hover: { y: -6 } }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className={`@container relative isolate flex h-full flex-col overflow-hidden rounded-[28px] border-[1.5px] border-white bg-white/80 p-4 shadow-[inset_0_1px_0_rgb(255_255_255),0_18px_40px_-20px_rgb(43_45_51/0.25)] backdrop-blur-xl transition-[border-color,box-shadow] duration-500 hover:shadow-[inset_0_1px_0_rgb(255_255_255),0_28px_50px_-20px_rgb(43_45_51/0.3)] ${t.ring}`}
    >
      {/* soft tinted glow that drifts on hover */}
      <motion.span
        aria-hidden
        className={`absolute -right-16 -top-16 -z-10 h-44 w-44 rounded-full blur-3xl ${t.glow}`}
        variants={{ rest: { x: 0, y: 0, scale: 1 }, hover: { x: -30, y: 20, scale: 1.3 } }}
        transition={{ type: "spring", stiffness: 60, damping: 14 }}
      />

      <div className="flex items-center gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold leading-tight">{label}</p>
          <p className="truncate text-xs font-medium text-muted">{caption}</p>
        </div>
        {trend && (
          <motion.span
            initial={{ scale: 0, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 500, damping: 16, delay: 1 }}
            className="ml-auto hidden shrink-0 items-center gap-0.5 rounded-pill bg-success/12 px-2 py-1 text-[11px] font-extrabold text-ink min-[440px]:inline-flex"
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3 text-success" aria-hidden>
              <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {trend}
          </motion.span>
        )}
      </div>

      <div className="mt-auto flex flex-col gap-2 pt-3 @[17rem]:flex-row @[17rem]:items-end @[17rem]:gap-4">
        <p className="flex shrink-0 items-baseline gap-1 font-extrabold leading-none tracking-tight">
          <span className="text-4xl">
            <Counter value={value} />
          </span>
          {unit && <span className="text-xs font-bold text-muted">{unit}</span>}
        </p>
        <div className="min-w-0 flex-1">
          {chart === "bars" ? <MiniBars series={series} tone={tone} labels={labels} /> : <MiniArea series={series} tone={tone} id={id.replace(/:/g, "")} />}
        </div>
      </div>

      {goal ? (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
            <span>Weekly goal</span>
            <span className="tabular-nums text-ink">{pct}%</span>
          </div>
          <div className="mt-1 h-1 overflow-hidden rounded-pill bg-ink/5">
            <motion.div
              className={`h-full rounded-pill ${t.bar}`}
              initial={{ width: 0 }}
              whileInView={{ width: `${pct}%` }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 50, damping: 14, delay: 0.8 }}
            />
          </div>
        </div>
      ) : null}
    </motion.div>
  );
}

/* ───────── Progress performance (3 months) ───────── */
const barTone = {
  brand: { bar: "bg-brand", dot: "bg-brand" },
  violet: { bar: "bg-violet", dot: "bg-violet" },
  muted: { bar: "bg-line", dot: "bg-muted/40" },
} as const;

export function ProgressPerformance() {
  const max = Math.max(...monthly.map((m) => m.lessons));
  const ref = useRef<HTMLElement>(null);

  // GSAP: bands pour down from the top, labels rise, on scroll
  useAnim(ref, (el) => {
    const q = gsap.utils.selector(el);
    gsap
      .timeline({ scrollTrigger: { trigger: el, start: "top 85%", once: true } })
      .from(q("[data-band]"), { scaleY: 0, transformOrigin: "top", duration: 1.2, stagger: 0.15, ease: "elastic.out(1, 0.6)" })
      .from(q("[data-label]"), { y: 20, autoAlpha: 0, stagger: 0.1, duration: 0.7 }, "-=0.9");
  });

  return (
    <section ref={ref} aria-labelledby="perf" className="h-full rounded-card border-[1.5px] border-line bg-white/75 p-5 backdrop-blur sm:p-6">
      <div className="flex items-center justify-between">
        <h2 id="perf" className="text-xl font-extrabold tracking-tight">
          Progress performance
        </h2>
        <motion.button
          aria-label="More options"
          whileHover={{ rotate: 90, backgroundColor: "var(--color-brand-soft)" }}
          whileTap={{ scale: 0.85 }}
          className="grid h-11 w-11 place-items-center rounded-full"
        >
          <DotsIcon />
        </motion.button>
      </div>
      <div className="mt-5 grid grid-cols-3 overflow-hidden rounded-2xl">
        {monthly.map((m) => (
          <div key={m.month} className="hatch relative h-24 border-l-2 border-dashed border-line bg-app first:border-l-0 sm:h-28">
            <motion.div
              className="h-full"
              style={{ height: `${22 + (m.lessons / max) * 36}%` }}
              whileHover={{ height: `${30 + (m.lessons / max) * 50}%` }}
              transition={{ type: "spring", stiffness: 200, damping: 14 }}
            >
              <div data-band className={`h-full w-full ${barTone[m.tone].bar}`} />
            </motion.div>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3">
        {monthly.map((m) => (
          <div key={m.month} data-label className="flex items-start gap-2 px-1">
            <span className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${barTone[m.tone].dot}`} />
            <div>
              <p className="font-bold">{m.month}</p>
              <p className="text-xs text-muted">{m.lessons} lessons</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
