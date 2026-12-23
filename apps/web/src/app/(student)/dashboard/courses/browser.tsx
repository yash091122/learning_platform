"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { CourseCard } from "@/components/course-card";
import { ArrowLeft, BookIcon, BrainIcon, ChatIcon, CodeIcon, PlayIcon, SearchIcon, ServerIcon, StarIcon } from "@/components/icons";
import { PillTabs } from "@/components/student/kit";
import { ReviewDialog, useReviews } from "@/components/student/review";
import { GradCap, Sparkle, Star } from "@/components/illustrations";
import { ParallaxLayer, ParallaxStage } from "@/components/motion";
import { gsap, splitChars, useAnim } from "@/lib/gsap";
import { categories, courses } from "@/lib/data";

type Cat = (typeof categories)[number];

const CAT_ICON: Record<Cat, typeof CodeIcon> = {
  All: BookIcon,
  DSA: CodeIcon,
  Aptitude: BrainIcon,
  "System Design": ServerIcon,
  Interviews: ChatIcon,
};

const spring = { type: "spring", stiffness: 420, damping: 32 } as const;

const TABS = ["Ongoing", "Upcoming", "Completed"] as const;
type Tab = (typeof TABS)[number];
const STATUS = { Ongoing: "ongoing", Upcoming: "upcoming", Completed: "completed" } as const;
const EMPTY: Record<Tab, string> = {
  Ongoing: "Courses with live classes running right now show here.",
  Upcoming: "Batches you have paid for that have not started yet show here.",
  Completed: "Finished courses show here, with your certificate and a chance to rate them.",
};

export function CoursesBrowser() {
  const [cat, setCat] = useState<Cat>("All");
  const [tab, setTab] = useState<Tab>("Ongoing");
  const [q, setQ] = useState("");
  const [rating, setRating] = useState<(typeof courses)[number] | null>(null);
  const [reviews] = useReviews();
  const hero = useRef<HTMLElement>(null);

  const list = useMemo(
    () => courses.filter((c) => c.status === STATUS[tab] && (cat === "All" || c.category === cat) && c.title.toLowerCase().includes(q.trim().toLowerCase())),
    [cat, q, tab],
  );
  const totalLessons = courses.reduce((a, c) => a + c.lessonsTotal, 0);

  // GSAP: hero intro + cap drifts on scroll
  useAnim(hero, (el) => {
    gsap.set(el, { autoAlpha: 1 });
    const $ = gsap.utils.selector(el);
    const title = splitChars($("[data-c='title']"));
    gsap
      .timeline({ defaults: { ease: "expo.out" } })
      .from(el, { yPercent: -12, autoAlpha: 0, duration: 1, clearProps: "transform" })
      .from($("[data-c='back']"), { scale: 0, rotate: -90, duration: 0.8, ease: "back.out(2)" }, "-=0.6")
      .from(title.chars, { yPercent: 120, rotate: 10, stagger: 0.035, duration: 1.1 }, "-=0.6")
      .from($("[data-c='cap']"), { x: 220, y: -120, rotate: 60, scale: 0.4, duration: 1.6, ease: "elastic.out(1, 0.6)" }, "-=1.2")
      .from($("[data-c='pop']"), { scale: 0, rotate: 180, stagger: 0.1, duration: 0.8, ease: "back.out(2.5)" }, "-=1.1")
      .from($("[data-c='pill']"), { y: 40, autoAlpha: 0, stagger: 0.1, duration: 0.9 }, "-=1.1");
    gsap.to($("[data-c='cap-scroll']"), {
      y: 70,
      rotate: -12,
      ease: "none",
      scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: 0.6 },
    });
  });

  return (
    <div className="-mx-4 -mt-5 sm:mx-0 sm:mt-0">
      {/* Orange hero */}
      <ParallaxStage>
        <section ref={hero} data-anim className="relative isolate overflow-hidden bg-brand px-5 pb-16 pt-6 sm:rounded-[40px] sm:px-8 sm:pb-10 sm:pt-8">
          <svg aria-hidden viewBox="0 0 400 300" className="absolute inset-0 -z-10 h-full w-full fill-none stroke-ink/15">
            <path d="M120 0c-20 60 40 90 20 160s-80 80-60 140" strokeWidth="2" strokeDasharray="8 10" />
            <path d="M260 300c30-60 120-40 140-120" strokeWidth="2" strokeDasharray="8 10" />
          </svg>
          <motion.span
            aria-hidden
            className="absolute -right-20 -top-20 -z-10 h-80 w-80 rounded-full bg-butter/40 blur-3xl"
            animate={{ scale: [1, 1.25, 1], x: [0, -30, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          />

          <motion.span data-c="back" className="inline-block" whileHover={{ x: -4, scale: 1.06 }} whileTap={{ scale: 0.9 }}>
            <Link href="/dashboard" aria-label="Back to home" className="grid h-14 w-14 place-items-center rounded-full border-[1.5px] border-ink/15 transition-colors hover:bg-white/25">
              <ArrowLeft />
            </Link>
          </motion.span>

          <ParallaxLayer depth={26} className="absolute right-[34%] top-10 w-9">
            <span data-c="pop" className="block">
              <Star className="w-9" delay={300} />
            </span>
          </ParallaxLayer>
          <ParallaxLayer depth={32} className="absolute right-[12%] top-12 w-5">
            <span data-c="pop" className="block">
              <Sparkle className="w-5" delay={900} />
            </span>
          </ParallaxLayer>
          <ParallaxLayer depth={18} className="absolute right-[46%] top-28 w-4">
            <span data-c="pop" className="block">
              <Sparkle className="w-4" delay={1500} />
            </span>
          </ParallaxLayer>
          <ParallaxLayer depth={-16} className="absolute -right-6 top-16 w-[55%] max-w-[320px] sm:right-6 sm:top-8">
            <div data-c="cap-scroll">
              <div data-c="cap">
                <GradCap className="animate-float w-full drop-shadow-[0_24px_20px_rgb(194_98_43/0.35)] [--r:-6deg]" />
              </div>
            </div>
          </ParallaxLayer>

          <h1 data-c="title" className="fluid-h1 relative mt-16 max-w-[8ch] font-extrabold sm:mt-20">
            My courses
          </h1>

          <div className="relative mt-6 flex flex-wrap gap-3">
            <span data-c="pill" className="shine flex min-h-12 items-center gap-2.5 rounded-pill bg-ink px-5 font-bold text-white">
              <BookIcon width={18} height={18} /> {courses.length} Subjects
            </span>
            <span data-c="pill" className="flex min-h-12 items-center gap-2.5 rounded-pill bg-brand-soft/45 px-5 font-bold backdrop-blur">
              <PlayIcon width={16} height={16} /> {totalLessons} Lessons
            </span>
          </div>
        </section>
      </ParallaxStage>

      {/* Sheet */}
      <motion.section
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 110, damping: 18, delay: 0.5 }}
        className="relative -mt-10 rounded-t-[36px] bg-app px-4 pb-4 pt-5 sm:mt-6 sm:rounded-none sm:bg-transparent sm:p-0"
      >
        <label className="group relative block">
          <span className="sr-only">Search courses</span>
          <motion.span className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted" animate={{ rotate: q ? 90 : 0, scale: q ? 1.15 : 1 }}>
            <SearchIcon width={20} height={20} />
          </motion.span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search your courses"
            className="min-h-12 w-full rounded-pill border-[1.5px] border-line bg-white pl-13 pr-5 font-medium outline-none transition-shadow duration-300 placeholder:text-muted focus:border-brand focus:shadow-[0_0_0_6px_var(--color-brand-soft)]"
          />
        </label>

        <PillTabs
          tabs={TABS}
          value={tab}
          onChange={setTab}
          label="Course status"
          counts={{ Ongoing: courses.filter((c) => c.status === "ongoing").length, Upcoming: courses.filter((c) => c.status === "upcoming").length, Completed: courses.filter((c) => c.status === "completed").length }}
          className="mt-4"
        />

        <div role="tablist" aria-label="Filter by subject" className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {categories.map((c, i) => {
            const Icon = CAT_ICON[c];
            const on = c === cat;
            return (
              <motion.button
                key={c}
                role="tab"
                aria-selected={on}
                onClick={() => setCat(c)}
                initial={{ opacity: 0, y: 20, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 22, delay: 0.7 + i * 0.06 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.92 }}
                className={`relative flex min-h-12 shrink-0 items-center gap-2.5 rounded-pill border-[1.5px] py-1.5 pl-1.5 pr-5 font-semibold transition-colors duration-300 ${
                  on ? "border-ink text-white" : "border-line bg-white text-ink"
                }`}
              >
                {on && <motion.span layoutId="chip-active" className="absolute -inset-[1.5px] rounded-pill bg-ink" transition={spring} />}
                <motion.span
                  className={`relative grid h-9 w-9 place-items-center rounded-full transition-colors ${on ? "bg-brand text-ink" : "bg-brand-soft text-brand-deep"}`}
                  animate={on ? { rotate: [0, -20, 15, 0] } : { rotate: 0 }}
                  transition={{ duration: 0.5 }}
                >
                  <Icon width={18} height={18} />
                </motion.span>
                <span className="relative">{c}</span>
              </motion.button>
            );
          })}
        </div>

        <motion.div layout className="mt-5 grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.map((c, i) => (
              <motion.div
                key={c.id}
                id={c.id}
                layout
                initial={{ opacity: 0, scale: 0.8, y: 40, rotate: -3 }}
                animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.8, rotate: 3, filter: "blur(6px)" }}
                transition={{ type: "spring", stiffness: 260, damping: 24, delay: i * 0.05 }}
                className="flex h-full scroll-mt-6 flex-col gap-2"
              >
                <CourseCard course={c} />
                {c.status === "completed" && (
                  <button
                    onClick={() => setRating(c)}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-pill border-[1.5px] border-line bg-white/80 text-sm font-bold transition-colors hover:border-ink/30"
                  >
                    <StarIcon width={16} height={16} className="text-butter" />
                    {reviews[c.id] ? `You rated it ${reviews[c.id]}/5` : "Rate this course"}
                  </button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        <AnimatePresence>
          {!list.length && (
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="mt-8 flex flex-col items-center rounded-card border-[1.5px] border-dashed border-line bg-white/70 px-6 py-12 text-center"
            >
              <motion.span animate={{ rotate: [0, 15, -15, 0], y: [0, -6, 0] }} transition={{ duration: 2.2, repeat: Infinity }}>
                <Star className="w-12" />
              </motion.span>
              <p className="mt-3 text-lg font-extrabold">{q || cat !== "All" ? "No courses match that" : `Nothing ${tab.toLowerCase()} yet`}</p>
              <p className="mt-1 max-w-sm text-sm text-muted">{q || cat !== "All" ? "Try another word or subject." : EMPTY[tab]}</p>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  setQ("");
                  setCat("All");
                }}
                className="shine mt-5 min-h-12 rounded-pill bg-brand px-6 font-bold text-ink"
              >
                Clear filters
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>
      {rating && <ReviewDialog courseId={rating.id} title={rating.title} open={!!rating} onClose={() => setRating(null)} />}
    </div>
  );
}
