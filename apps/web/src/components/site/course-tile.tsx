"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { Course } from "@/lib/catalog";
import { getTutor } from "@/lib/catalog";
import { rupees, shortDate } from "@/lib/site";
import { BrainIcon, ChatIcon, CodeIcon, FileIcon, ServerIcon, StarIcon, TargetIcon } from "../icons";
import { Avatar } from "../ui";
import { DayPills } from "../kit";

export const COURSE_ICONS = { code: CodeIcon, brain: BrainIcon, server: ServerIcon, chat: ChatIcon, file: FileIcon, target: TargetIcon };

/* Cover colours per tone (tinted fill + deep border, as the design system asks). */
const COVER = {
  dark: { cover: "bg-ink text-white", icon: "bg-brand text-ink", dots: "text-white/10" },
  violet: { cover: "bg-violet text-ink", icon: "bg-white text-violet-deep", dots: "text-white/30" },
  peach: { cover: "bg-brand text-ink", icon: "bg-white text-brand-deep", dots: "text-white/35" },
  mint: { cover: "bg-mint text-ink", icon: "bg-white text-success", dots: "text-white/40" },
} as const;

export function CourseTile({ course, index = 0 }: { course: Course; index?: number }) {
  const t = COVER[course.tone];
  const Icon = COURSE_ICONS[course.icon];
  const tutor = getTutor(course.tutor);
  const next = course.batches.find((b) => b.seatsLeft > 0);
  const off = Math.round((1 - course.pricePaise / course.mrpPaise) * 100);

  return (
    <motion.article
      initial="rest"
      whileHover="hover"
      animate="rest"
      className="group relative flex h-full flex-col rounded-[28px] border-[1.5px] border-white bg-white/80 p-2 shadow-[0_18px_40px_-28px_rgb(43_45_51/0.35)] backdrop-blur transition-shadow duration-500 hover:shadow-lift"
    >
      {/* cover */}
      <div className={`relative h-36 overflow-hidden rounded-[22px] ${t.cover}`}>
        <svg aria-hidden className={`absolute inset-0 h-full w-full ${t.dots}`}>
          <defs>
            <pattern id={`dots-${course.slug}`} width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.6" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#dots-${course.slug})`} />
        </svg>
        <motion.span
          variants={{ rest: { rotate: index % 2 ? 6 : -6, y: 0 }, hover: { rotate: 0, y: -4, scale: 1.08 } }}
          transition={{ type: "spring", stiffness: 260, damping: 14 }}
          className={`absolute bottom-4 left-4 grid h-14 w-14 place-items-center rounded-[18px] shadow-soft ${t.icon}`}
        >
          <Icon width={26} height={26} />
        </motion.span>
        <span className="absolute right-3 top-3 rounded-pill bg-white/90 px-2.5 py-1 text-[11px] font-bold text-ink">{course.level}</span>
        <span className="absolute bottom-4 right-4 text-right text-[11px] font-semibold leading-tight opacity-80">
          {course.category}
          <br />
          {course.language}
        </span>
      </div>

      {/* body */}
      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        <h3 className="text-[17px] font-extrabold leading-snug tracking-tight">
          <Link href={`/courses/${course.slug}`} className="after:absolute after:inset-0 after:rounded-[28px]">
            {course.title}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{course.short}</p>

        <div className="mt-3 flex items-center gap-2 text-sm">
          {tutor && <Avatar seed={tutor.avatarSeed} size={24} ring={false} />}
          <span className="truncate font-semibold">{tutor?.name}</span>
          <span className="ml-auto inline-flex shrink-0 items-center gap-1 font-bold">
            <StarIcon width={14} height={14} className="text-warning" />
            {course.rating}
            <span className="font-medium text-muted">({course.reviewCount})</span>
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-dashed border-line pt-3 text-xs">
          {next ? (
            <>
              <DayPills days={next.days} />
              <span className="font-semibold text-muted">Starts {shortDate(next.start)}</span>
            </>
          ) : (
            <span className="font-semibold text-danger">All batches full · join waitlist</span>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between pt-4">
          <p>
            <span className="text-xl font-extrabold tracking-tight">{rupees(course.pricePaise)}</span>
            <span className="ml-2 text-sm text-muted line-through">{rupees(course.mrpPaise)}</span>
          </p>
          {off > 0 && <span className="rounded-pill bg-mint/50 px-2 py-0.5 text-xs font-bold text-ink">{off}% off</span>}
        </div>
      </div>
    </motion.article>
  );
}

export function CourseTileSkeleton() {
  return (
    <div className="rounded-[28px] border-[1.5px] border-white bg-white/70 p-2" aria-hidden>
      <div className="skeleton h-36 rounded-[22px]" />
      <div className="space-y-3 p-3">
        <div className="skeleton h-5 w-4/5 rounded-pill" />
        <div className="skeleton h-4 w-full rounded-pill" />
        <div className="skeleton h-4 w-2/3 rounded-pill" />
        <div className="skeleton h-6 w-1/3 rounded-pill" />
      </div>
    </div>
  );
}
