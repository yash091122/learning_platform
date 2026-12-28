"use client";

/* The landing's poster in the colour of a student's course: the course itself (the pill at its foot fills as far as it has been done), or a test in it. */
import Link from "next/link";
import { motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { hueOf, hueVars } from "@/lib/course-hue";
import { scheduleByDay, type Course } from "@/lib/data";
import { shortCourse } from "@/lib/student";
import { Art } from "../art";
import { CourseCard } from "../course-card";
import { ArrowRight } from "../icons";
import { artOf, COVER } from "../site/course-tile";

const DAYS = ["Today", "Tomorrow", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** When the next class is; for a batch that has not started, its days. */
function nextClass(c: Course) {
  if (c.status === "completed") return "";
  if (c.status === "upcoming") return c.batch.split(" · ").slice(0, 2).join(", ");
  const day = DAYS.findIndex((_, d) => scheduleByDay[d]?.some((s) => s.courseId === c.id));
  if (day < 0) return "No class this week";
  return `${DAYS[day]}, ${scheduleByDay[day].find((s) => s.courseId === c.id)!.time.replace(":00", "")}`;
}

type PosterProps = {
  course: Course;
  /** Without one it is a poster to look at, not to press. */
  href?: string;
  title: string;
  sub: string;
  /** Beside the drawing; with it the poster is larger. */
  detail?: ReactNode;
  /** In the white pill, which is filled as far as `done` (in %). */
  foot: string;
  done?: number;
};

export function Poster({ course, href, title, sub, detail, foot, done }: PosterProps) {
  const look = `home-poster group relative flex h-full flex-col overflow-hidden rounded-[32px] p-5 text-ink ${detail ? "min-h-72 @md:p-7" : "min-h-56 md:min-h-64"} ${COVER}`;
  const style = hueVars(hueOf(course.category)) as CSSProperties;
  const inner = (
    <>
      <h3 className={`relative z-10 max-w-[11em] leading-tight ${detail ? "text-2xl @md:text-[2.4rem] @md:leading-none" : "text-lg"}`}>{title}</h3>
      <p className="relative z-10 mt-1.5 text-sm">{sub}</p>
      <Art
        name={artOf(course)}
        className={`absolute bottom-[5.5rem] right-5 w-24 rotate-6 transition-transform duration-700 ease-spring group-hover:-translate-y-2 group-hover:-rotate-3 group-hover:scale-110 md:w-[36%] ${detail ? "md:max-w-32 @md:bottom-24 @md:right-9 @md:w-[30%] @md:max-w-44" : "md:max-w-30"}`}
      />
      {detail && <p className="relative mt-auto max-w-[58%] pb-4 pt-6 text-sm leading-snug">{detail}</p>}
      <span className={`relative flex h-14 items-center justify-between overflow-hidden rounded-pill bg-white pl-5 pr-1.5 text-ink ${detail ? "" : "mt-auto"}`}>
        {done !== undefined && (
          <motion.span aria-hidden className="absolute inset-y-0 left-0 rounded-r-pill bg-(--hue-soft) opacity-55" initial={{ width: 0 }} whileInView={{ width: `${done}%` }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 45, damping: 14, delay: 0.35 }} />
        )}
        <span className="relative font-semibold first-letter:uppercase">{foot}</span>
        {href && (
          <span className="relative grid h-11 w-11 place-items-center rounded-full bg-press text-white">
            <ArrowRight width={18} height={18} className="transition-transform duration-300 group-hover:translate-x-0.5" />
          </span>
        )}
      </span>
    </>
  );
  return (
    <div className="@container h-full">
      {href ? (
        <Link href={href} style={style} className={`${look} transition-colors duration-300 hover:text-(--hue-over)`}>
          <span aria-hidden className="poster-flood" />
          {inner}
        </Link>
      ) : (
        <div style={style} className={look}>
          {inner}
        </div>
      )}
    </div>
  );
}

/** The student's own course; `detail` adds what is waiting to be done. */
export function CoursePoster({ course: c, detail }: { course: Course; detail?: boolean }) {
  const done = Math.round((c.lessonsDone / c.lessonsTotal) * 100);
  const starts = c.status === "upcoming" ? c.batch.split(" · ").at(-1) : undefined;
  const due = c.pending?.reduce((n, p) => n + parseInt(p), 0);
  const meta = c.status === "completed" ? "Completed" : [nextClass(c), starts?.toLowerCase(), detail && due && `${due} due`].filter(Boolean).join(" · ");
  return <CourseCard cover={c.cover} category={c.category} href={`/dashboard/courses/${c.id}`} title={shortCourse(c.id)} meta={meta} figure={c.status === "ongoing" ? `${done}%` : undefined} action={c.status === "ongoing" ? "Continue" : "View course"} done={c.status === "ongoing" ? done : undefined} />;
}
