"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { scheduleByDay, type Course, type Tone } from "@/lib/data";
import {
  BrainIcon,
  ChatIcon,
  CodeIcon,
  ExternalIcon,
  ServerIcon,
} from "./icons";
import { ArrowButton, AvatarStack } from "./ui";
import { Magnetic } from "./motion";

const ICONS = {
  code: CodeIcon,
  brain: BrainIcon,
  server: ServerIcon,
  chat: ChatIcon,
};

export const toneStyles: Record<
  Tone,
  {
    card: string;
    overline: string;
    chip: string;
    swirl: string;
    track: string;
    bar: string;
  }
> = {
  dark: {
    card: "bg-ink text-white border-ink",
    overline: "text-brand",
    chip: "bg-ink-2 text-brand",
    swirl: "stroke-white/10",
    track: "bg-white/10",
    bar: "bg-brand",
  },
  violet: {
    card: "bg-violet text-ink border-violet-deep",
    overline: "text-ink/75",
    chip: "bg-violet-soft text-violet-deep",
    swirl: "stroke-white/25",
    track: "bg-white/35",
    bar: "bg-ink",
  },
  peach: {
    card: "bg-brand text-ink border-brand-deep",
    overline: "text-ink/75",
    chip: "bg-brand-soft text-brand-deep",
    swirl: "stroke-white/30",
    track: "bg-white/40",
    bar: "bg-ink",
  },
  mint: {
    card: "bg-mint text-ink border-success",
    overline: "text-ink/75",
    chip: "bg-white/70 text-ink",
    swirl: "stroke-white/35",
    track: "bg-white/45",
    bar: "bg-ink",
  },
};

export function CourseCard({ course }: { course: Course }) {
  const t = toneStyles[course.tone];
  const Icon = ICONS[course.icon];
  const pct = Math.round((course.lessonsDone / course.lessonsTotal) * 100);
  return (
    <motion.article
      initial="rest"
      animate="rest"
      whileHover="hover"
      variants={{ rest: { y: 0 }, hover: { y: -8 } }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={`relative isolate flex h-full min-h-[260px] flex-col overflow-hidden rounded-card border-[1.5px] p-5 transition-shadow duration-500 hover:shadow-lift sm:p-6 ${t.card}`}
    >
      {/* soft light that blooms on hover */}
      <motion.span
        aria-hidden
        className="absolute -bottom-24 -left-16 -z-10 h-56 w-56 rounded-full bg-white blur-2xl"
        variants={{
          rest: { opacity: 0, scale: 0.6 },
          hover: { opacity: 0.22, scale: 1 },
        }}
        transition={{ duration: 0.6 }}
      />
      {/* decorative swirl */}
      <motion.svg
        aria-hidden
        viewBox="0 0 200 200"
        className={`absolute -right-10 -top-6 -z-10 w-56 fill-none ${t.swirl}`}
        variants={{
          rest: { rotate: 0, scale: 1 },
          hover: { rotate: 25, scale: 1.15 },
        }}
        transition={{ type: "spring", stiffness: 60, damping: 12 }}
      >
        <path
          d="M180 10c-40 30-10 70-50 90s-80-20-90 30 60 70 120 40"
          strokeWidth="22"
          strokeLinecap="round"
        />
      </motion.svg>

      <div className="flex items-start justify-between">
        <motion.span
          className={`grid h-14 w-14 place-items-center rounded-full ${t.chip}`}
          variants={{
            rest: { rotate: 0, y: 0, scale: 1 },
            hover: { rotate: [0, -20, 12, -6, 0], y: -4, scale: 1.1 },
          }}
          transition={{ duration: 0.6 }}
        >
          <Icon width={26} height={26} />
        </motion.span>
        <motion.span
          whileHover={{ scale: 1.15, rotate: 12 }}
          whileTap={{ scale: 0.9 }}
        >
          <Link
            href={`/dashboard/courses/${course.id}`}
            aria-label={`Open ${course.title}`}
            className="relative z-10 grid h-12 w-12 place-items-center rounded-full bg-ink text-white ring-1 ring-white/10"
          >
            <ExternalIcon width={20} height={20} />
          </Link>
        </motion.span>
      </div>

      <div className="mt-6 flex items-center gap-2">
        <p
          className={`text-xs font-bold uppercase tracking-wide ${t.overline}`}
        >
          {course.overline}
        </p>
        <motion.span
          className="ml-auto rounded-pill bg-white/15 px-2 py-0.5 text-[11px] font-extrabold backdrop-blur"
          variants={{
            rest: { opacity: 0, scale: 0.6, x: 10 },
            hover: { opacity: 1, scale: 1, x: 0 },
          }}
          transition={{ type: "spring", stiffness: 500, damping: 22 }}
        >
          {pct}% done
        </motion.span>
      </div>
      <h3 className="mt-1.5 max-w-[16ch] text-[1.35rem] font-extrabold leading-tight tracking-tight">
        {/* the whole card opens the course; the buttons sit above this overlay */}
        <Link
          href={`/dashboard/courses/${course.id}`}
          className="after:absolute after:inset-0 after:rounded-card"
        >
          {course.title}
        </Link>
      </h3>

      <div className="mt-4 flex items-center gap-3 text-xs font-semibold">
        <div className={`h-2 flex-1 overflow-hidden rounded-pill ${t.track}`}>
          <motion.div
            className={`h-full rounded-pill ${t.bar}`}
            initial={{ width: "0%" }}
            whileInView={{ width: `${pct}%` }}
            viewport={{ once: true }}
            transition={{
              type: "spring",
              stiffness: 60,
              damping: 14,
              delay: 0.3,
            }}
          />
        </div>
        <span className="tabular-nums opacity-80">
          {course.lessonsDone}/{course.lessonsTotal}
        </span>
      </div>

      <NextLine course={course} />

      <div className="mt-auto flex items-end justify-between pt-5">
        <AvatarStack
          seeds={[6, 1, 9]}
          extra={course.students}
          size={38}
          dark={course.tone === "dark"}
        />
        <Magnetic>
          <span className="relative z-10">
            <ArrowButton
              href={`/dashboard/courses/${course.id}`}
              label={`Continue ${course.title}`}
              variant="light"
              size={60}
            />
          </span>
        </Magnetic>
      </div>
    </motion.article>
  );
}

const DAY_LABEL = ["Today", "Tomorrow", "Wed", "Thu", "Fri", "Sat", "Sun"];

/* Next class + tags for pending work */
function NextLine({ course }: { course: Course }) {
  const next = Object.entries(scheduleByDay)
    .flatMap(([d, list]) => list.filter((c) => c.courseId === course.id).map((c) => ({ ...c, d: Number(d) })))
    .sort((a, b) => a.d - b.d)[0];
  const text =
    course.status === "completed" ? "Course completed" : course.status === "upcoming" ? course.batch : next ? `Next: ${DAY_LABEL[next.d]}, ${next.time}` : "No class this week";
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
      <span className="opacity-80">{text}</span>
      {course.pending?.map((p) => (
        <span key={p} className="rounded-pill bg-white/20 px-2 py-0.5 font-bold backdrop-blur">
          {p}
        </span>
      ))}
    </div>
  );
}
