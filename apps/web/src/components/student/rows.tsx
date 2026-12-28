/* The open lists of the student pages (assignments, schedule): lines under hairlines, each in the colour of its course. */
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { hueOf, hueVars } from "@/lib/course-hue";
import { courseById, shortCourse } from "@/lib/student";
import { Art } from "../art";
import { artOf } from "../site/course-tile";

export const courseHue = (id: string) => hueVars(hueOf(courseById(id)?.category ?? "")) as CSSProperties;

/** A course's name behind a dot in its own colour. */
export function CourseDot({ id }: { id: string }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap" style={courseHue(id)}>
      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-(--hue-main)" />
      {shortCourse(id)}
    </span>
  );
}

/** One open line of a list, in an `<li>`: what counts most in large lettering, what it is, and its course's drawing.
   The hairline fills with the course's colour under the pointer. */
export function Row({ href, courseId, lead, title, meta, action, quiet }: { href: string; courseId: string; lead: ReactNode; title: string; meta: ReactNode; action?: ReactNode; /** Over and done with. */ quiet?: boolean }) {
  const course = courseById(courseId);
  return (
    <div className="@container">
      <div
        style={courseHue(courseId)}
        className="group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 border-t border-ink/10 py-5 @2xl:min-h-28 @2xl:grid-cols-[10.5rem_minmax(0,1fr)_auto_auto]"
      >
        <span aria-hidden className="absolute inset-x-0 -top-px h-0.5 origin-left scale-x-0 bg-(--hue-main) transition-transform duration-500 ease-out-soft group-hover:scale-x-100" />
        <p className={`whitespace-nowrap font-head text-2xl font-extrabold tracking-tight @2xl:text-3xl ${quiet ? "text-muted" : ""}`}>{lead}</p>
        <div className="col-start-1 min-w-0 @2xl:col-start-2">
          <Link href={href} className={`text-lg font-semibold leading-snug after:absolute after:inset-0 ${quiet ? "text-muted" : ""}`}>
            {title}
          </Link>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted">{meta}</p>
        </div>
        {course && !quiet && <Art name={artOf(course)} className="hidden w-14 transition-transform duration-500 ease-spring group-hover:-translate-y-1 group-hover:-rotate-12 group-hover:scale-110 @2xl:col-start-3 @2xl:block" />}
        {action && <div className="relative z-10 col-start-2 row-span-2 row-start-1 @2xl:col-start-4 @2xl:row-span-1 @2xl:min-w-24 @2xl:text-right">{action}</div>}
      </div>
    </div>
  );
}
