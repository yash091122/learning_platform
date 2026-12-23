"use client";

import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "motion/react";
import { useRef, useState, type ReactNode } from "react";
import {
  activeCourses,
  CATEGORIES,
  HOME_FAQ,
  STATS,
  TESTIMONIALS,
  TUTORS,
  upcomingBatches,
} from "@/lib/catalog";
import { istTime, rupees, shortDate } from "@/lib/site";
import { gsap, useAnim } from "@/lib/gsap";
import { ArrowLeft, ArrowRight, CheckIcon, PlayIcon, StarIcon } from "../icons";
import { Counter, Reveal } from "../motion";
import { ArrowButton, Avatar, AvatarStack } from "../ui";
import {
  Accordion,
  Button,
  ButtonLink,
  DayPills,
  Dialog,
  Field,
  HandNote,
  SeatsBar,
  Tape,
  useToast,
} from "../kit";
import { CourseTile } from "./course-tile";
import { OrbitStage } from "./orbit-hero";
import { Journey } from "./journey";

/* ───────── shared section heading ───────── */
function SectionHead({
  note,
  title,
  body,
  action,
  center,
}: {
  note?: string;
  title: ReactNode;
  body?: string;
  action?: ReactNode;
  center?: boolean;
}) {
  return (
    <div
      className={`flex flex-col gap-4 ${center ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between"}`}
    >
      <div className={center ? "max-w-2xl" : "max-w-xl"}>
        {note && (
          <p className="font-hand text-2xl leading-none text-brand-deep -rotate-2">
            {note}
          </p>
        )}
        <h2 className="mt-2 text-[clamp(1.9rem,1.3rem+2.4vw,3rem)] font-extrabold leading-[1.05] tracking-[-0.035em]">
          {title}
        </h2>
        {body && (
          <p className="mt-3 text-[17px] leading-relaxed text-ink/70">{body}</p>
        )}
      </div>
      {action}
    </div>
  );
}

/* ═════════ HERO ═════════ */
function Hero({ onDemo }: { onDemo: () => void }) {
  const ref = useRef<HTMLElement>(null);
  useAnim(ref, (el) => {
    gsap.set(el.querySelectorAll("[data-anim]"), { autoAlpha: 1 });
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.from(el.querySelectorAll("[data-l]"), {
      yPercent: 110,
      rotate: 2.5,
      duration: 1.0,
      stagger: 0.08,
    })
      .from(
        el.querySelector("[data-mark]"),
        { scaleX: 0, duration: 0.65, ease: "power3.inOut" },
        "-=0.45",
      )
      .from(
        el.querySelectorAll("[data-fade]"),
        { y: 20, autoAlpha: 0, duration: 0.85, stagger: 0.08 },
        "-=0.65",
      );
  });

  return (
    <section
      ref={ref}
      className="relative pt-1 sm:pt-2"
      aria-labelledby="hero-title"
    >
      <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center px-4 text-center sm:px-8">
        <div
          data-anim
          data-fade
          className="inline-flex max-w-full flex-nowrap items-center justify-center gap-2 rounded-pill border-[1.5px] border-white bg-white/80 py-1 pl-1.5 pr-3 text-[11px] font-semibold shadow-soft backdrop-blur-md sm:gap-2.5 sm:py-1.5 sm:pr-4 sm:text-sm"
        >
          <AvatarStack seeds={[5, 0, 8, 2]} size={24} />
          <span className="flex items-center gap-1 whitespace-nowrap sm:gap-1.5">
            <StarIcon
              width={13}
              height={13}
              className="shrink-0 text-warning"
            />
            <strong>{STATS.avgRating}</strong>
            <span className="text-muted">·</span>
            <span>
              Trusted by <Counter value={STATS.students} grouped />+ students
            </span>
            <span className="hidden rounded-pill bg-ink px-2 py-0.5 text-[11px] font-bold text-brand sm:inline-block">
              Jan batches open
            </span>
          </span>
        </div>

        <h1
          id="hero-title"
          data-anim
          className="isolate mt-4 text-[clamp(2.05rem,1.25rem+3.2vw,3.9rem)] font-extrabold leading-[1.03] tracking-[-0.045em] sm:mt-5"
        >
          <span className="-mb-[0.14em] block overflow-hidden pb-[0.14em]">
            <span data-l className="block">
              Crack placements with tutors
            </span>
          </span>
          <span className="-mb-[0.14em] block overflow-hidden pb-[0.14em]">
            <span data-l className="block">
              who’ve done the{" "}
              <span className="relative ml-[0.06em] inline-block whitespace-nowrap">
                <span
                  data-mark
                  aria-hidden
                  className="absolute -inset-x-1.5 bottom-[0.06em] -z-10 h-[0.42em] origin-left -rotate-1 rounded-[6px] bg-brand"
                />
                hiring.
              </span>
            </span>
          </span>
        </h1>

        <p
          data-anim
          data-fade
          className="mt-3.5 max-w-xl text-[15px] leading-relaxed text-ink/70 sm:mt-4 sm:text-[17px]"
        >
          Live classes on fixed days, small batches and mock interviews with
          honest feedback. Built around a college timetable, not a startup’s.
        </p>

        <div
          data-anim
          data-fade
          className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:mt-6"
        >
          <ButtonLink href="/courses" size="lg" arrow>
            Browse courses
          </ButtonLink>
          <Button variant="ghost" size="lg" onClick={onDemo}>
            <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-white">
              <PlayIcon width={12} height={12} />
            </span>
            Watch free demo
          </Button>
        </div>
      </div>

      <OrbitStage />
    </section>
  );
}

/* ═════════ STARTING SOON ═════════ */
function StartingSoon() {
  const soon = upcomingBatches(3);
  return (
    <section
      className="mx-auto max-w-6xl px-5 py-12 sm:px-8"
      aria-labelledby="soon-title"
    >
      <SectionHead
        note="don’t miss these"
        title={<span id="soon-title">Starting soon</span>}
        action={
          <Link
            href="/courses?sort=start"
            className="inline-flex min-h-11 items-center gap-1 font-bold text-brand-deep hover:underline"
          >
            All start dates <ArrowRight width={16} height={16} />
          </Link>
        }
      />
      {soon.length ? (
        <Reveal className="mt-8 grid gap-4 md:grid-cols-3">
          {soon.map(({ course, batch }, i) => (
            <article
              key={batch.id}
              data-reveal
              className={`flex flex-col rounded-[28px] border-[1.5px] p-5 ${
                i === 0
                  ? "border-ink bg-ink text-white"
                  : i === 1
                    ? "border-violet-deep/40 bg-violet-soft"
                    : "border-brand-deep/30 bg-brand-soft"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p
                    className={`text-xs font-bold uppercase tracking-wider ${i === 0 ? "text-brand" : "text-muted"}`}
                  >
                    {shortDate(batch.start)}
                  </p>
                  <h3 className="mt-1 text-lg font-extrabold leading-snug">
                    {course.title}
                  </h3>
                </div>
                <ArrowButton
                  href={`/courses/${course.slug}?tab=batches`}
                  label={`See batches for ${course.title}`}
                  variant={i === 0 ? "light" : "dark"}
                  size={46}
                />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <DayPills days={batch.days} dark={i === 0} />
                <span
                  className={`text-sm font-semibold ${i === 0 ? "text-white/70" : "text-ink/70"}`}
                >
                  {istTime(batch.time)} IST
                </span>
              </div>
              <div className="mt-auto pt-5">
                <SeatsBar
                  left={batch.seatsLeft}
                  total={batch.seatsTotal}
                  dark={i === 0}
                />
              </div>
            </article>
          ))}
        </Reveal>
      ) : (
        <Waitlist />
      )}
    </section>
  );
}

function Waitlist() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!/^\S+@\S+\.\S+$/.test(email))
          return setError("Enter an email like name@college.edu");
        setError("");
        toast({
          tone: "success",
          text: "You are on the list. We will email you first.",
        });
        setEmail("");
      }}
      className="mt-8 flex flex-col gap-3 rounded-[28px] border-[1.5px] border-dashed border-ink/20 bg-white/70 p-6 sm:flex-row sm:items-start"
    >
      <p className="flex-1 font-semibold">
        No batches are open right now. Leave your email and we will tell you the
        day one opens.
      </p>
      <Field
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={error}
        className="sm:w-72"
      />
      <Button type="submit" className="sm:mt-7">
        Join waitlist
      </Button>
    </form>
  );
}

/* ═════════ CATEGORIES ═════════ */
const CHIP_TONES = [
  "bg-brand",
  "bg-violet",
  "bg-mint",
  "bg-butter",
  "bg-blush",
  "bg-sky",
  "bg-brand-soft",
];
function Categories() {
  return (
    <section
      className="mx-auto max-w-6xl px-5 py-10 sm:px-8"
      aria-labelledby="cat-title"
    >
      <h2 id="cat-title" className="sr-only">
        Browse by topic
      </h2>
      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
        <span className="mr-1 font-hand text-2xl text-brand-deep">
          what do you need?
        </span>
        {CATEGORIES.map((c, i) => {
          const n = activeCourses.filter((x) => x.category === c).length;
          return (
            <motion.span
              key={c}
              initial={{ opacity: 0, y: 20, rotate: i % 2 ? 4 : -4 }}
              whileInView={{ opacity: 1, y: 0, rotate: 0 }}
              viewport={{ once: true }}
              transition={{
                type: "spring",
                stiffness: 200,
                damping: 16,
                delay: i * 0.05,
              }}
              whileHover={{ y: -3, rotate: i % 2 ? 2 : -2 }}
            >
              <Link
                href={`/courses?category=${encodeURIComponent(c)}`}
                className="inline-flex min-h-12 items-center gap-2 rounded-pill border-[1.5px] border-white bg-white/80 py-2 pl-2 pr-4 font-bold shadow-[0_10px_24px_-18px_rgb(43_45_51/0.5)] backdrop-blur transition-colors hover:border-ink"
              >
                <span
                  className={`grid h-8 min-w-8 place-items-center rounded-full px-1 text-xs font-extrabold ${CHIP_TONES[i]}`}
                >
                  {n}
                </span>
                {c}
              </Link>
            </motion.span>
          );
        })}
      </div>
    </section>
  );
}

/* ═════════ FEATURED CAROUSEL ═════════ */
function Featured() {
  const track = useRef<HTMLUListElement>(null);
  const featured = [...activeCourses]
    .sort((a, b) => b.students - a.students)
    .slice(0, 8);
  const scroll = (dir: 1 | -1) =>
    track.current?.scrollBy({
      left: dir * (track.current.clientWidth * 0.8),
      behavior: "smooth",
    });
  return (
    <section className="py-12" aria-labelledby="feat-title">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHead
          note="most loved"
          title={<span id="feat-title">Courses students finish</span>}
          body="Not the longest list. The ones people actually complete, sorted by how many joined last season."
          action={
            <div className="flex gap-2">
              {([-1, 1] as const).map((d) => (
                <motion.button
                  key={d}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => scroll(d)}
                  aria-label={d < 0 ? "Previous courses" : "Next courses"}
                  className="grid h-12 w-12 place-items-center rounded-full border-[1.5px] border-ink/15 bg-white transition-colors hover:bg-ink hover:text-white"
                >
                  {d < 0 ? (
                    <ArrowLeft width={20} height={20} />
                  ) : (
                    <ArrowRight width={20} height={20} />
                  )}
                </motion.button>
              ))}
            </div>
          }
        />
      </div>
      <ul
        ref={track}
        className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 pb-6 sm:px-8 lg:px-[max(2rem,calc((100vw_-_72rem)/2_+_2rem))]"
        aria-label="Featured courses"
      >
        {featured.map((c, i) => (
          <motion.li
            key={c.slug}
            initial={{ opacity: 0, x: 60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "0px 0px -10% 0px" }}
            transition={{
              type: "spring",
              stiffness: 120,
              damping: 18,
              delay: Math.min(i, 4) * 0.06,
            }}
            className="w-[82%] max-w-[310px] shrink-0 snap-start sm:w-[300px]"
          >
            <CourseTile course={c} index={i} />
          </motion.li>
        ))}
        <li className="grid w-[60%] max-w-[220px] shrink-0 snap-start place-items-center">
          <Link
            href="/courses"
            className="group flex flex-col items-center gap-3 text-center font-extrabold"
          >
            <span className="grid h-20 w-20 place-items-center rounded-full bg-ink text-white transition-transform duration-500 group-hover:rotate-[-45deg] group-hover:scale-110">
              <ArrowRight width={28} height={28} />
            </span>
            See all {activeCourses.length} courses
          </Link>
        </li>
      </ul>
    </section>
  );
}

/* ═════════ HOW IT WORKS ═════════ */
/* ═════════ TUTORS ═════════ */
function Tutors() {
  const picks = TUTORS.filter((t) => t.approved).slice(0, 3);
  const tapes = ["butter", "blush", "sky"] as const;
  return (
    <section
      className="mx-auto max-w-6xl px-5 py-16 sm:px-8"
      aria-labelledby="tutor-title"
    >
      <SectionHead
        note="the humans"
        title={
          <span id="tutor-title">
            Taught by people who sit on interview panels
          </span>
        }
        action={
          <ButtonLink href="/tutors" variant="ghost" arrow>
            Meet all tutors
          </ButtonLink>
        }
      />
      <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {picks.map((t, i) => (
          <motion.article
            key={t.slug}
            initial={{ opacity: 0, y: 60, rotate: 0 }}
            whileInView={{ opacity: 1, y: 0, rotate: [-2.5, 1.5, -1][i] }}
            whileHover={{ rotate: 0, y: -6 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{
              type: "spring",
              stiffness: 140,
              damping: 16,
              delay: i * 0.08,
            }}
            className="relative rounded-[8px] bg-white p-3 pb-5 shadow-[0_24px_50px_-28px_rgb(43_45_51/0.55)]"
          >
            <Tape
              tone={tapes[i]}
              className="-top-3 left-1/2 -translate-x-1/2 rotate-2"
            />
            <div
              className={`grid aspect-[4/3] place-items-center rounded-[4px] ${["bg-brand-soft", "bg-violet-soft", "bg-mint/40"][i]}`}
            >
              <Avatar
                seed={t.avatarSeed}
                size={120}
                ring={false}
                label={t.name}
              />
            </div>
            <p className="mt-4 px-2 font-hand text-2xl leading-none text-ink/80">
              “{t.headline}”
            </p>
            <div className="mt-3 flex items-end justify-between gap-2 px-2">
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold">
                  <Link
                    href={`/tutors/${t.slug}`}
                    className="after:absolute after:inset-0"
                  >
                    {t.name}
                  </Link>
                </h3>
                <p className="truncate text-sm text-muted">{t.background[0]}</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-ink px-2.5 py-1 text-xs font-bold text-white">
                <StarIcon width={12} height={12} className="text-butter" />{" "}
                {t.rating}
              </span>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}

/* ═════════ TESTIMONIALS ═════════ */
const NOTE_TONES = ["bg-butter", "bg-blush/80", "bg-sky/70", "bg-mint/70"];
function Testimonials() {
  return (
    <section
      className="relative overflow-hidden py-16"
      aria-labelledby="love-title"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHead
          center
          note="straight from the group chat"
          title={<span id="love-title">What students tell us</span>}
        />
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TESTIMONIALS.map((t, i) => (
            <motion.li
              key={t.name}
              initial={{ opacity: 0, y: 40, rotate: 0 }}
              whileInView={{ opacity: 1, y: 0, rotate: t.rotate }}
              whileHover={{ rotate: 0, scale: 1.03 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{
                type: "spring",
                stiffness: 160,
                damping: 14,
                delay: i * 0.07,
              }}
              className={`relative flex flex-col rounded-[6px] p-5 pt-7 shadow-[0_22px_40px_-26px_rgb(43_45_51/0.6)] ${NOTE_TONES[i % 4]} ${i % 2 ? "lg:translate-y-8" : ""}`}
            >
              <span
                aria-hidden
                className="absolute left-1/2 top-2 h-3 w-3 -translate-x-1/2 rounded-full bg-danger shadow-[inset_-2px_-2px_0_rgb(0_0_0/0.2)]"
              />
              <blockquote className="flex-1 text-[15px] font-medium leading-relaxed">
                “{t.text}”
              </blockquote>
              <footer className="mt-5 flex items-center gap-2.5">
                <Avatar seed={t.seed} size={34} ring={false} />
                <span className="text-sm leading-tight">
                  <span className="block font-extrabold">{t.name}</span>
                  <span className="text-ink/65">{t.role}</span>
                </span>
              </footer>
            </motion.li>
          ))}
        </ul>
        <p className="mt-14 text-center text-xs text-muted">
          First names only. We leave company names out unless a student asks us
          to include them.
        </p>
      </div>
    </section>
  );
}

/* ═════════ PRICING TEASER ═════════ */
function Pricing() {
  const min = Math.min(...activeCourses.map((c) => c.pricePaise));
  const perks = [
    "All live classes + recordings for 12 months",
    "Notes, assignments and weekly quizzes",
    "Doubt support between classes",
    "Certificate you can share",
    "7-day refund if it is not for you",
  ];
  return (
    <section
      className="mx-auto max-w-6xl px-5 py-16 sm:px-8"
      aria-labelledby="price-title"
    >
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <Reveal className="relative overflow-hidden rounded-[36px] border-[1.5px] border-brand-deep bg-brand p-7 sm:p-10">
          <span
            aria-hidden
            className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/25"
          />
          <p className="font-hand text-2xl text-ink/80">honest pricing</p>
          <h2
            id="price-title"
            className="mt-1 text-[clamp(1.9rem,1.3rem+2.4vw,3rem)] font-extrabold leading-[1.05] tracking-[-0.035em]"
          >
            Courses from
            <span className="mt-1 block text-[clamp(3.5rem,2.5rem+5vw,6.5rem)] leading-none">
              {rupees(min)}
            </span>
          </h2>
          <p className="mt-3 text-ink/75">
            Prices include GST. You see the full breakup before you pay.
          </p>
          <ul
            className="mt-6 flex flex-wrap gap-2"
            aria-label="Payment options"
          >
            {["UPI", "Cards", "Netbanking", "No-cost EMI"].map((b, i) => (
              <motion.li
                key={b}
                initial={{ scale: 0 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true }}
                transition={{
                  type: "spring",
                  stiffness: 300,
                  damping: 14,
                  delay: 0.3 + i * 0.07,
                }}
                className={`rounded-pill px-4 py-2 text-sm font-extrabold ${i === 3 ? "bg-ink text-white" : "bg-white text-ink"}`}
              >
                {b}
              </motion.li>
            ))}
          </ul>
          <div className="mt-8">
            <ButtonLink href="/courses" variant="dark" size="lg" arrow>
              See prices
            </ButtonLink>
          </div>
        </Reveal>
        <Reveal
          delay={0.1}
          className="rounded-[36px] border-[1.5px] border-white bg-white/80 p-7 backdrop-blur sm:p-10"
        >
          <p className="text-lg font-extrabold">Every course comes with</p>
          <ul className="mt-5 space-y-3.5">
            {perks.map((p) => (
              <li
                key={p}
                className="flex items-start gap-3 text-[15px] font-medium"
              >
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-mint">
                  <CheckIcon width={14} height={14} strokeWidth={3} />
                </span>
                {p}
              </li>
            ))}
          </ul>
          <HandNote
            arrow="left"
            className="mt-6 flex-row-reverse items-center gap-2"
          >
            no hidden fees. ever.
          </HandNote>
        </Reveal>
      </div>
    </section>
  );
}

/* ═════════ FAQ ═════════ */
function Faq() {
  return (
    <section
      className="mx-auto max-w-6xl px-5 pb-4 pt-16 sm:px-8 sm:pb-6"
      aria-labelledby="faq-title"
    >
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <SectionHead
            note="good questions"
            title={<span id="faq-title">Before you ask</span>}
          />
          <p className="mt-4 text-ink/70">
            Still unsure? A real person answers on WhatsApp, usually within the
            hour.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/help" variant="ghost">
              More answers
            </ButtonLink>
            <ButtonLink href="/contact" variant="dark">
              Talk to us
            </ButtonLink>
          </div>
        </div>
        <Accordion items={HOME_FAQ} defaultOpen={0} />
      </div>
    </section>
  );
}

/* ═════════ sticky mobile CTA ═════════ */
function StickyCta() {
  const { scrollY } = useScroll();
  const [show, setShow] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setShow(y > 700));
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          exit={{ y: 100 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="pb-safe fixed inset-x-3 bottom-3 z-30 sm:hidden"
        >
          <div className="flex items-center gap-2 rounded-pill bg-ink p-1.5 pl-5 text-white shadow-lift">
            <span className="flex-1 text-sm font-semibold">
              From {rupees(Math.min(...activeCourses.map((c) => c.pricePaise)))}
            </span>
            <ButtonLink href="/courses" className="!min-h-11">
              Enroll now
            </ButtonLink>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ═════════ demo video modal ═════════ */
const DEMO_VIDEO_SRC = ""; // set to the Bunny Stream URL when the recording is uploaded
export function DemoModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="A 2-minute look inside a class"
      wide
    >
      <div className="relative aspect-video overflow-hidden rounded-[22px] bg-ink">
        {DEMO_VIDEO_SRC ? (
          <video
            src={DEMO_VIDEO_SRC}
            controls
            autoPlay
            playsInline
            className="h-full w-full"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-white">
            <motion.span
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="grid h-16 w-16 place-items-center rounded-full bg-brand text-ink"
            >
              <PlayIcon width={24} height={24} />
            </motion.span>
            <p className="font-extrabold">The demo recording is being edited</p>
            <p className="max-w-xs text-sm text-white/65">
              Until then, sit in on a free live class. Same tutors, same format.
            </p>
          </div>
        )}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Free live demos run every week.</p>
        <ButtonLink href="/demo" arrow>
          Book a free live demo
        </ButtonLink>
      </div>
    </Dialog>
  );
}

/* ═════════ page ═════════ */
export function Landing() {
  const [demo, setDemo] = useState(false);
  return (
    <>
      <Hero onDemo={() => setDemo(true)} />
      <StartingSoon />
      <Categories />
      <Featured />
      <Journey />
      <Tutors />
      <Testimonials />
      <Pricing />
      <Faq />
      <StickyCta />
      <DemoModal open={demo} onClose={() => setDemo(false)} />
    </>
  );
}
