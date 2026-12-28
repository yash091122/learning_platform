"use client";

/* The one card of the courses and the tutors (site/tutors.tsx): a cover like a poster (shapes, two bubbles, a student and the thing the course teaches)
   and over its foot a panel of frosted glass: the title, the date with one figure on the right, and a button. The words on the cover: `lib/course-covers.ts`. */
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { COVERS } from "@/lib/course-covers";
import { hueOf, hueVars } from "@/lib/course-hue";
import { ArrowRight } from "./icons";

/** The shapes behind the student: a sun, a hill, a leaf, a ring, arrows, a grid and a star. */
function Shapes() {
  return (
    <svg viewBox="0 0 400 336" preserveAspectRatio="xMidYMin slice" className="course-shapes">
      <g fill="var(--hue-leaf)">
        <circle cx="0" cy="92" r="66" />
        <path d="M247-8h26v34h18l-31 32-31-32h18Z" />
        <path d="M408 204h-28v-18l-32 31 32 31v-18h28Z" />
      </g>
      <g fill="var(--hue-sun)">
        <circle cx="318" cy="142" r="98" />
        <path d="M40 336a100 100 0 0 1 200 0Z" />
      </g>
      <path d="M12 140v110M36 140v110M60 140v110M84 140v110M0 152h96M0 176h96M0 200h96M0 224h96M340 0v66M364 0v66M388 0v66M328 14h72M328 38h72" stroke="#fff" strokeOpacity=".5" />
      <circle cx="4" cy="262" r="30" fill="#fff" />
      <circle cx="4" cy="262" r="15" fill="var(--color-ink)" />
      <path className="course-star" d="M29 38v32M13 54h32M17.7 42.7l22.6 22.6M40.3 42.7l-22.6 22.6" stroke="var(--color-ink)" strokeWidth="6" />
    </svg>
  );
}

/** The layers drift a few pixels apart as the pointer crosses the card (`.course-card` in glass.css). */
const drift = (e: PointerEvent<HTMLElement>) => {
  if (e.pointerType !== "mouse") return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--x", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
  e.currentTarget.style.setProperty("--y", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
};
const settle = (e: PointerEvent<HTMLElement>) => {
  e.currentTarget.style.removeProperty("--x");
  e.currentTarget.style.removeProperty("--y");
};

type PosterProps = {
  category: string;
  /** Without one it is a picture, not a link. */
  href?: string;
  /** The person's picture, a cut-out that ends flat at the bottom; `alt` when the card does not say who it is. */
  who: string;
  alt?: string;
  /** The catalog course whose 3D object floats on it. */
  object: string;
  /** The words of the two bubbles. */
  says: readonly [label: string, hook: string];
  className?: string;
  /** What stands on the glass. */
  children: ReactNode;
};

/** The poster and its glass, for the courses and the tutors. */
export function PosterCard({ category, href, who, alt = "", object, says, className = "", children }: PosterProps) {
  const person = (label: string) => <Image src={who} alt={label} width={760} height={760} sizes="(min-width: 1024px) 260px, (min-width: 640px) 34vw, 66vw" />;
  const card = {
    style: hueVars(hueOf(category)) as CSSProperties,
    onPointerMove: drift,
    onPointerLeave: settle,
    className: `course-card group relative flex h-full w-full flex-col overflow-hidden rounded-[32px] p-2 pt-[70cqw] text-ink ${className}`,
  };
  const inside = (
    <>
      {/* the glass bar above the page redraws what is behind it: it takes the plain colour of the card, or scrolling stalls */}
      <span aria-hidden={!alt} data-glass-skip="" className="course-cover">
        <Shapes />
        <span className="course-object">
          <Image src={`/courses/${object}-object.webp`} alt="" width={420} height={420} sizes="130px" />
        </span>
        <span className="course-who">{person(alt)}</span>
        <span className="course-says">
          <b>{says[0]}</b>
          <span>{says[1]}</span>
        </span>
      </span>
      <span className="course-panel relative flex flex-1 flex-col rounded-[25px] p-3.5 pt-4">
        <span aria-hidden data-glass-skip="" className="course-frost">
          <span>{person("")}</span>
        </span>
        {children}
      </span>
    </>
  );
  return <div className="@container h-full">{href ? <Link href={href} {...card}>{inside}</Link> : <div {...card}>{inside}</div>}</div>;
}

type FootProps = {
  title: string;
  /** Under the title: when it starts, or the next class. */
  meta: string;
  /** The one figure on the right: the price, or how much is done. */
  figure?: ReactNode;
  action: string;
  /** Fills the button as far as the course has been done (in %). */
  done?: number;
};

/** What a card that is a link says: the title, a line with one figure on the right, and the button. */
export function PosterFoot({ title, meta, figure, action, done }: FootProps) {
  return (
    <>
      <h3 className="relative px-0.5 text-balance text-[1.1rem] leading-[1.15] [overflow-wrap:anywhere] @xs:text-xl">{title}</h3>
      <span className="relative mt-auto flex items-baseline justify-between gap-2 px-0.5 pb-3.5 pt-2">
        <span className="min-w-0 text-sm text-ink/80">{meta}</span>
        {figure && <b className="shrink-0 text-lg font-bold leading-none @xs:text-xl">{figure}</b>}
      </span>
      <span className="course-go relative flex h-11 shrink-0 items-center justify-center overflow-hidden rounded-pill text-[15px] font-semibold">
        {!!done && <span aria-hidden className="course-done" style={{ width: `${done}%` }} />}
        <span className="relative">{action}</span>
        <ArrowRight width={17} height={17} className="relative ml-2 transition-transform duration-500 ease-spring group-hover:translate-x-1" />
      </span>
    </>
  );
}

/** `cover` is the catalog course whose pictures and words it shows. */
export function CourseCard({ cover, category, href, ...foot }: FootProps & { cover: string; category: string; href: string }) {
  return (
    <PosterCard category={category} href={href} who={`/courses/${cover}-student.webp`} object={cover} says={COVERS[cover]}>
      <PosterFoot {...foot} />
    </PosterCard>
  );
}

export function CourseCardSkeleton() {
  return <div aria-hidden className="skeleton aspect-[3/4] rounded-[32px]" />;
}
