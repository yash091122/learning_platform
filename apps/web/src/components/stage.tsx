"use client";

/* The open course page, shared by the public page (site/course-detail.tsx) and the student's course (also used by /teach and /help): a shape in the
   course's colour that changes with every view, icon steps, and rows as bands. Styles: `.stage-*` in app/glass.css.
   The root is `<Stage>`, whose class `stage` (and `stage-app` inside the app shell) says where the lettering starts. */
import { AnimatePresence, motion, type Variants } from "motion/react";
import Image from "next/image";
import { useId, useState, type ComponentType, type KeyboardEvent, type ReactNode, type SVGProps } from "react";
import { hueOf, hueVars } from "@/lib/course-hue";
import { Art } from "./art";
import { PlusIcon } from "./icons";
import { AnimatedTitle, ParallaxLayer } from "./motion";

export const SPRING = { type: "spring", stiffness: 170, damping: 19 } as const;
export const LIST: Variants = { show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };
export const ITEM: Variants = {
  hide: { opacity: 0, x: 48 },
  show: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 190, damping: 24 } },
};

/** The page in the colour of the course (lib/course-hue.ts). What is pressed stays red. */
export function Stage({ category, className = "", children }: { category: string; className?: string; children: ReactNode }) {
  return (
    <div className={`stage ${className}`} style={hueVars(hueOf(category))}>
      <div aria-hidden data-glass-skip className="stage-air" />
      {children}
    </div>
  );
}

/* `art` is a drawing's name (without one, the course's own 3D object), `tilt` its angle */
export type StageTab<T extends string = string> = { id: T; label: string; title: string; Icon: ComponentType<SVGProps<SVGSVGElement>>; art: string | null; tilt: number };

/* All outlines have the same commands, so one flows into the next. */
const BLOBS = [
  "M0 0L76 0C91 0 101 9 100 23L92 73C90 86 82 91 69 92.5L9 100C4 100.6 0 100 0 97Z",
  "M0 0L70 0C84 0 92 8 93 20L99 70C101 85 91 94 78 94L10 97C4 97.4 0 97 0 93Z",
  "M0 0L82 0C95 0 102 12 98 25L88 66C84 82 78 88 64 91L12 99C5 100.4 0 99 0 95Z",
  "M0 0L72 0C88 0 97 7 97 21L96 76C96 90 87 96 73 95L8 93C3 92.6 0 92 0 88Z",
  "M0 0L79 0C93 0 100 11 99 24L94 68C92 83 82 89 70 92L13 100C5 101 0 100 0 96Z",
];

/* From which width the page has two columns (the app's sidebar takes room, so later there). */
const RED = {
  lg: {
    box: "min-h-[560px] pt-24 sm:min-h-[540px] sm:pt-28 lg:min-h-0 lg:flex-1 lg:pr-0 lg:pt-[clamp(7.5rem,15dvh,9.5rem)]",
    art: "bottom-[13.5rem] right-3 w-28 sm:bottom-[17rem] sm:right-[12%] sm:w-44 lg:-right-[min(19%,7.5rem)] lg:bottom-auto lg:top-[30%] lg:w-[clamp(180px,17vw,250px)]",
    who: "lg:bottom-[3%] lg:right-[7%] lg:w-[clamp(230px,23vw,340px)]",
  },
  xl: {
    box: "min-h-[600px] pt-5 lg:pt-8 xl:min-h-0 xl:flex-1 xl:pr-0",
    art: "bottom-[15.75rem] right-2 w-[5.5rem] sm:bottom-[17rem] sm:right-[12%] sm:w-44 xl:-right-[5rem] xl:bottom-auto xl:top-[34%] xl:w-[clamp(180px,15vw,230px)]",
    who: "xl:bottom-[2%] xl:right-[7%] xl:w-[clamp(210px,18vw,280px)]",
  },
} as const;

/** The shapes of the course card's cover, across the whole colour. The sun stays in the lower right corner, behind the student. */
function Shapes({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 600 760" preserveAspectRatio="xMaxYMax slice" className="absolute inset-0 h-full w-full">
      <g fill="var(--hue-leaf)">
        <circle cx="0" cy="250" r="96" />
        <path d="M506 84h34v44h24l-41 42-41-42h24Z" />
        <path d="M420 716h-38v-24l-42 41 42 41v-24h38Z" />
      </g>
      <g fill="var(--hue-sun)">
        <circle cx="446" cy="560" r="166" />
        <circle cx="150" cy="770" r="120" />
      </g>
      <path d="M20 560v170M54 560v170M88 560v170M122 560v170M0 580h142M0 614h142M0 648h142M0 682h142" stroke="white" strokeOpacity=".45" strokeWidth="1.5" className="max-xl:hidden" />
      <path d="M510 110v130M544 110v130M578 110v130M490 130h110M490 164h110M490 198h110" stroke="white" strokeOpacity=".45" strokeWidth="1.5" />
      <circle cx="0" cy="690" r="42" fill="white" />
      <circle cx="0" cy="690" r="21" fill="var(--color-ink)" />
      {/* a turn for every view */}
      <motion.path initial={false} animate={{ rotate: index * 90 }} transition={{ type: "spring", stiffness: 70, damping: 13 }} d="M262 616v52M236 642h52M243.6 623.6l36.8 36.8M280.4 623.6l-36.8 36.8" stroke="var(--color-ink)" strokeWidth="10" />
    </svg>
  );
}

/** The coloured shape in the look of the course card's cover: its shapes, its student, and over its edge the thing the course teaches,
    or the drawing of the view. `cover` is the catalog slug whose pictures it shows (`who` puts someone else in it); `children` is written on it. */
export function StageRed({ index = 0, view, cover, who = `/courses/${cover}-student.webp`, wide, children }: { index?: number; view: Pick<StageTab, "id" | "art" | "tilt">; cover: string; who?: string; wide: keyof typeof RED; children: ReactNode }) {
  const id = useId();
  const morph = { initial: false, animate: { d: BLOBS[index % BLOBS.length] }, transition: { type: "spring", stiffness: 70, damping: 13 } } as const;
  return (
    <div className={`relative flex flex-col pb-28 pl-[var(--left)] pr-[var(--right)] text-ink ${RED[wide].box}`}>
      <span aria-hidden className="stage-glow" />
      {/* skipped by the glass buttons, which would picture its colours as black */}
      <svg aria-hidden data-glass-skip viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0.9" y2="1">
            <stop stopColor="var(--hue-main)" />
            <stop offset="0.55" stopColor="var(--hue-glow)" />
            <stop offset="1" stopColor="var(--hue-main)" />
          </linearGradient>
          <clipPath id={`${id}-cut`} clipPathUnits="objectBoundingBox">
            <motion.path d={BLOBS[0]} {...morph} transform="scale(0.01)" />
          </clipPath>
        </defs>
        <motion.path d={BLOBS[0]} {...morph} fill={`url(#${id})`} />
      </svg>
      <div aria-hidden data-glass-skip className="pointer-events-none absolute inset-0" style={{ clipPath: `url(#${id}-cut)` }}>
        <Shapes index={index} />
        <ParallaxLayer depth={-12} className={`absolute bottom-[2%] right-[2%] w-[48%] sm:right-[8%] sm:w-72 ${RED[wide].who}`}>
          <Image src={who} alt="" width={760} height={760} loading="eager" sizes="(min-width: 640px) 330px, 48vw" className="h-auto w-full" />
        </ParallaxLayer>
      </div>

      <div className="relative">{children}</div>

      <ParallaxLayer depth={18} className={`pointer-events-none absolute ${RED[wide].art}`}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={view.id}
            className="block"
            initial={{ opacity: 0, scale: 0.3, rotate: view.tilt - 100, y: 60 }}
            animate={{ opacity: 1, scale: 1, rotate: view.art ? view.tilt : 0, y: 0 }}
            exit={{ opacity: 0, scale: 0.4, rotate: view.tilt + 90, y: -70 }}
            transition={{ type: "spring", stiffness: 130, damping: 14 }}
          >
            {view.art ? <Art name={view.art} className="stage-art" /> : <Image src={`/courses/${cover}-object.webp`} alt="" width={420} height={420} loading="eager" sizes="270px" className="stage-art stage-object h-auto w-full" />}
          </motion.span>
        </AnimatePresence>
      </ParallaxLayer>
    </div>
  );
}

export function StageTitle({ text }: { text: string }) {
  return (
    <AnimatedTitle
      as="h1"
      text={text}
      by="words"
      delay={0.15}
      className={`mt-5 font-extrabold leading-[1.06] ${text.length > 24 ? "max-w-[8.6em] text-[clamp(1.7rem,1.15rem+1.4vw,2.4rem)]" : "max-w-[7.2em] text-[clamp(2.1rem,1.35rem+2.1vw,3.3rem)]"}`}
    />
  );
}

/** Which view is shown. */
export function StageSteps<T extends string>({ tabs, value, onSelect, label = "Course sections", className = "" }: { tabs: readonly StageTab<T>[]; label?: string; value: T; onSelect: (t: T) => void; className?: string }) {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = tabs[(tabs.findIndex((t) => t.id === value) + step + tabs.length) % tabs.length].id;
    onSelect(next);
    document.getElementById(`tab-${next}`)?.focus();
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className={`relative py-5 pl-[calc(var(--left)-0.5rem)] pr-[calc(var(--right)-0.5rem)] ${className}`}>
      {tabs.map((t) => {
        const on = t.id === value;
        return (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={on}
            aria-controls={on ? `panel-${t.id}` : undefined}
            tabIndex={on ? 0 : -1}
            onClick={() => onSelect(t.id)}
            className={`group relative grid h-[60px] min-w-[60px] shrink-0 place-items-center content-center gap-1 rounded-[20px] px-1 text-[11px] font-semibold transition-colors ${on ? "text-brand-deep" : "text-muted hover:text-ink"}`}
          >
            {on && <motion.span layoutId="course-step" transition={{ type: "spring", stiffness: 320, damping: 26 }} className="absolute inset-0 rounded-[20px] bg-white shadow-soft" />}
            <t.Icon width={21} height={21} className="relative transition-transform duration-300 group-hover:-translate-y-0.5" />
            <span className="relative">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The heading and rows of the view that is shown. `aside` sits to the right of the heading. */
export function StageView({ view, aside, children }: { view: StageTab; aside?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="stage-pad flex items-start justify-between gap-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.h2
            key={view.id}
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={{ duration: 0.22 }}
            className="max-w-[8em] text-[clamp(1.7rem,1.2rem+1.5vw,2.5rem)] leading-[1.12]"
          >
            {view.title}
          </motion.h2>
        </AnimatePresence>
        {aside}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view.id}
          id={`panel-${view.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${view.id}`}
          initial="hide"
          animate="show"
          exit={{ opacity: 0, x: -30, transition: { duration: 0.16 } }}
          variants={LIST}
          className="stage-rows mt-6"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </>
  );
}

/* ───────── rows ───────── */
export function Heads({ left, right }: { left: string; right?: string }) {
  return (
    <motion.p variants={ITEM} className="stage-pad flex justify-between pb-3 text-xs font-semibold uppercase tracking-wider text-muted">
      <span>{left}</span>
      <span>{right}</span>
    </motion.p>
  );
}

export type RowItem = { title: string; meta?: string; art?: string; lead?: ReactNode; body: ReactNode };

/* One line of a list that opens to show more. */
function Row({ title, meta, art, lead, body, open, onToggle }: RowItem & { open: boolean; onToggle: () => void }) {
  const id = useId();
  return (
    <motion.div variants={ITEM} className="stage-pad stage-row">
      <h3>
        <button id={`${id}-b`} aria-expanded={open} aria-controls={`${id}-p`} onClick={onToggle} className="group flex min-h-[76px] w-full items-center gap-3 py-2 text-left sm:gap-5">
          {lead}
          <span className="min-w-0 flex-1 text-[17px] leading-snug">{title}</span>
          {meta && <span className="shrink-0 text-sm font-medium text-muted">{meta}</span>}
          {art && (
            <span className="hidden w-14 shrink-0 transition-transform duration-500 ease-spring group-hover:-translate-y-1 group-hover:-rotate-12 group-hover:scale-125 min-[400px]:block">
              <Art name={art} />
            </span>
          )}
          <PlusIcon width={20} height={20} className={`shrink-0 transition-transform duration-500 ease-spring ${open ? "rotate-[135deg] text-brand-deep" : "group-hover:rotate-90"}`} />
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`${id}-p`}
            role="region"
            aria-labelledby={`${id}-b`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 30 }}
            className="overflow-hidden"
          >
            <div className="pb-6 text-[15px] leading-relaxed text-ink/80">{body}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** Rows of which one is open at a time. Give `open` and `onOpen` to steer it from outside. */
export function Rows({ items, first = -1, open, onOpen }: { items: RowItem[]; first?: number; open?: number; onOpen?: (i: number) => void }) {
  const [own, setOwn] = useState(first);
  const at = open ?? own;
  const set = onOpen ?? setOwn;
  return items.map((it, i) => <Row key={it.title} {...it} open={at === i} onToggle={() => set(at === i ? -1 : i)} />);
}
