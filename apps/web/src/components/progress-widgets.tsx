"use client";

import Link from "next/link";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useRef, useState } from "react";
import { monthlyBars, weekly } from "@/lib/data";
import { ChartIcon, StarIcon } from "./icons";
import { Counter } from "./motion";
import { AvatarStack, Segmented } from "./ui";

const RANGES = ["Weekly", "Month"] as const;
type Range = (typeof RANGES)[number];

export function WeeklyChart() {
  const [range, setRange] = useState<Range>("Weekly");
  const data = range === "Weekly" ? weekly : monthlyBars;
  const [selected, setSelected] = useState(2);
  const max = Math.max(...data.map((d) => d.value));
  const lessons = data.reduce((a, d) => a + d.value, 0);
  const hours = Math.round(lessons / 4);
  const chartRef = useRef<HTMLUListElement>(null);
  const inView = useInView(chartRef, { once: true, margin: "0px 0px -10% 0px" });

  return (
    <motion.section
      aria-labelledby="chart-title"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 120, damping: 20, delay: 0.15 }}
      className="relative isolate overflow-hidden rounded-card border-[1.5px] border-brand bg-brand-soft/70 p-5 backdrop-blur sm:p-7"
    >
      {/* peach corner that breathes + soft swirl */}
      <motion.span
        aria-hidden
        className="absolute -left-10 -top-10 -z-10 h-40 w-40 bg-brand"
        animate={{ borderRadius: ["42%", "50% 36% 46% 40%", "42%"], rotate: [0, 20, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />
      <svg aria-hidden viewBox="0 0 300 300" className="animate-drift absolute -right-16 top-10 -z-10 w-80 fill-none stroke-white/60">
        <path d="M290 20C200 40 180 120 230 180S200 300 60 280" strokeWidth="30" strokeLinecap="round" />
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <motion.span
          className="grid h-16 w-16 place-items-center rounded-full bg-ink text-white shadow-soft"
          whileHover={{ rotate: 360 }}
          transition={{ type: "spring", stiffness: 120, damping: 12 }}
        >
          <ChartIcon width={26} height={26} />
          <span className="sr-only" id="chart-title">
            Lessons per {range === "Weekly" ? "day" : "month"}
          </span>
        </motion.span>
        <div className="w-[200px]">
          <Segmented label="Chart range" options={RANGES} value={range} onChange={setRange} />
        </div>
      </div>

      <div className="mt-6 flex items-end gap-4 sm:gap-6">
        <p className="font-extrabold tracking-tight">
          <span className="fluid-stat">
            <Counter value={lessons} duration={1.1} />
          </span>{" "}
          <span className="text-2xl">lessons</span>
        </p>
        <span aria-hidden className="mb-2 h-10 w-px bg-ink/15" />
        <p className="font-extrabold tracking-tight">
          <span className="fluid-stat">
            <Counter value={hours} duration={1.1} />
          </span>{" "}
          <span className="text-2xl">hours</span>
        </p>
      </div>

      <ul ref={chartRef} className="mt-12 grid h-64 grid-cols-5 items-end sm:h-72">
        {data.map((d, i) => {
          const pct = Math.max(22, (d.value / max) * 100);
          const active = i === selected;
          return (
            <li key={i} className="flex h-full flex-col items-center border-l border-dashed border-ink/10 first:border-l-0">
              <button
                onClick={() => setSelected(i)}
                aria-pressed={active}
                aria-label={`${d.day}: ${d.value} lessons`}
                className="group relative flex w-full flex-1 items-end justify-center"
              >
                <motion.span
                  className="relative flex w-[60%] max-w-14 flex-col"
                  initial={{ height: "0%" }}
                  animate={{ height: inView ? `${pct}%` : "0%" }}
                  whileHover={{ scaleX: 1.08 }}
                  whileTap={{ scaleX: 0.9 }}
                  transition={{ type: "spring", stiffness: 140, damping: 14, delay: inView ? i * 0.06 : 0 }}
                >
                  {active && (
                    <motion.span
                      layoutId="bar-tip"
                      aria-hidden
                      className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-pill bg-ink px-2.5 py-1 text-[11px] font-bold text-white shadow-soft"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    >
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span key={`${range}-${i}`} className="inline-block" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}>
                          {d.value} lessons
                        </motion.span>
                      </AnimatePresence>
                    </motion.span>
                  )}
                  <span className="flex h-full flex-col overflow-hidden rounded-pill">
                    <span className={`grid h-14 shrink-0 place-items-center text-xs font-extrabold text-white transition-colors duration-300 ${active ? "bg-ink" : "bg-brand-deep"}`}>
                      {d.value}
                    </span>
                    <span className={`flex-1 transition-colors duration-300 ${active ? "shine hatch bg-brand" : "bg-brand/70 group-hover:bg-brand/85"}`} />
                    <span className={`h-[35%] shrink-0 ${active ? "hatch bg-brand/70" : "bg-brand/35"}`} />
                  </span>
                </motion.span>
              </button>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={d.day}
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -12, opacity: 0 }}
                  className={`mt-3 text-sm transition-colors ${active ? "font-bold text-ink" : "text-muted"}`}
                >
                  {d.day}
                </motion.span>
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </motion.section>
  );
}

export function RatingCard() {
  return (
    <motion.div initial="rest" animate="rest" whileHover="hover" whileTap={{ scale: 0.98 }} variants={{ rest: { y: 0 }, hover: { y: -4 } }}>
      <Link
        href="/dashboard/progress"
        className="@container flex items-center gap-4 rounded-pill border-[1.5px] border-line bg-white/75 p-3 pr-4 backdrop-blur transition-shadow duration-500 hover:shadow-lift sm:p-4"
      >
        <motion.span
          className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-butter ring-4 ring-brand-soft"
          variants={{ rest: { rotate: 0 }, hover: { rotate: 360 } }}
          transition={{ type: "spring", stiffness: 70, damping: 10 }}
        >
          <motion.span
            className="grid h-10 w-10 place-items-center rounded-full bg-warning text-white"
            animate={{ scale: [1, 1.12, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <StarIcon width={20} height={20} />
          </motion.span>
        </motion.span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-extrabold">Rating of students</span>
          <span className="block text-sm text-muted">You are #7 this week</span>
        </span>
        <span className="hidden @[22rem]:block">
          <AvatarStack seeds={[5, 2, 8]} size={44} />
        </span>
      </Link>
    </motion.div>
  );
}
