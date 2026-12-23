"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toneStyles } from "@/components/course-card";
import {
  ArrowLeft,
  BrainIcon,
  CalendarIcon,
  ChatIcon,
  CheckIcon,
  ClockIcon,
  CodeIcon,
  PlayIcon,
  ServerIcon,
  VideoIcon,
} from "@/components/icons";
import { ArrowButton, Avatar, AvatarStack, LiveBadge } from "@/components/ui";
import { ButtonLink } from "@/components/kit";
import { AssignmentList } from "@/components/student/assignments";
import { Chip, Panel, PillTabs } from "@/components/student/kit";
import { MaterialList } from "@/components/student/materials";
import { RecordingList } from "@/components/student/recordings";
import { ReviewPrompt } from "@/components/student/review";
import { TestList } from "@/components/student/tests";
import { scheduleByDay, type Course } from "@/lib/data";
import { TUTORS } from "@/lib/catalog";
import { announcements, CATALOG_SLUG, certificates, sessions, threads } from "@/lib/student";
import { useSearchParams } from "next/navigation";

const ICONS = {
  code: CodeIcon,
  brain: BrainIcon,
  server: ServerIcon,
  chat: ChatIcon,
};
const WEEK = ["M", "T", "W", "T", "F", "S", "S"]; // scheduleByDay keys: 0 = today (Mon) … 6 = Sun
const DAY_NAME = [
  "Today",
  "Tomorrow",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const RING = {
  dark: { track: "stroke-white/10", bar: "stroke-brand" },
  violet: { track: "stroke-white/35", bar: "stroke-ink" },
  peach: { track: "stroke-white/40", bar: "stroke-ink" },
  mint: { track: "stroke-white/45", bar: "stroke-ink" },
} as const;
const spring = { type: "spring", stiffness: 160, damping: 20 } as const;

/* Recording length (mock until the API sends real durations): 45–75 min */
const recordingSecs = (n: number) => 45 * 60 + ((n * 577) % 1800);
function clock(secs: number) {
  const h = Math.floor(secs / 3600);
  const mm = String(Math.floor((secs % 3600) / 60)).padStart(h ? 2 : 1, "0");
  return h
    ? `${h}:${mm}:${String(secs % 60).padStart(2, "0")}`
    : `${mm}:${String(secs % 60).padStart(2, "0")}`;
}

type Lesson = { title: string; n: number; done: boolean };
type Module = { title: string; lessons: Lesson[]; done: number };

const TABS = ["Overview", "Schedule", "Recordings", "Materials", "Assignments", "Tests", "Doubts", "Certificate"] as const;
type Tab = (typeof TABS)[number];

export function CourseWorkspace({ course }: { course: Course }) {
  // access can be removed after a refund or a policy issue (the API returns 403 with a reason)
  if (useSearchParams().get("state") === "revoked") return <Revoked course={course} />;
  return <Workspace course={course} />;
}

function Workspace({ course }: { course: Course }) {
  // number every lesson so we know which are done and which is next
  let n = 0;
  const modules: Module[] = course.modules.map((m) => {
    const lessons = m.lessons.map((title) => ({
      title,
      n: ++n,
      done: n <= course.lessonsDone,
    }));
    return {
      title: m.title,
      lessons,
      done: lessons.filter((l) => l.done).length,
    };
  });
  const next = modules.flatMap((m) => m.lessons).find((l) => !l.done);
  const nextModule = Math.max(
    0,
    modules.findIndex((m) => m.lessons.some((l) => !l.done)),
  );
  const [sel, setSel] = useState(nextModule);
  const [flash, setFlash] = useState(0);
  const [tab, setTab] = useState<Tab>("Overview");

  const continueNext = () => {
    if (!next) return;
    setTab("Overview");
    setSel(nextModule);
    setFlash((f) => f + 1);
    setTimeout(
      () =>
        document
          .getElementById(`lesson-${next.n}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" }),
      320,
    );
  };

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/courses"
        className="group inline-flex min-h-11 items-center gap-2 rounded-pill bg-white/70 py-1.5 pl-1.5 pr-4 text-sm font-bold text-ink/75 backdrop-blur transition-colors hover:bg-white hover:text-ink"
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-white transition-transform group-hover:-translate-x-0.5">
          <ArrowLeft width={16} height={16} />
        </span>
        My courses
      </Link>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Hero
          course={course}
          modules={modules}
          next={next}
          onContinue={continueNext}
        />
        <NextClass course={course} />
      </div>

      {course.status !== "upcoming" && <ReviewPrompt courseId={course.id} title={course.title} attended={course.lessonsDone / course.lessonsTotal} />}

      <PillTabs tabs={TABS} value={tab} onChange={setTab} label="Course sections" />

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22 }}
        >
          {tab === "Overview" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_1fr] lg:items-start">
                <ModuleNav modules={modules} sel={sel} onSelect={setSel} />
                <ModulePanel
                  module={modules[sel]}
                  index={sel}
                  nextN={next?.n}
                  flash={flash}
                />
              </div>
              <OverviewExtras course={course} />
            </div>
          )}
          {tab === "Schedule" && <CourseSchedule course={course} />}
          {tab === "Recordings" && <RecordingList courseId={course.id} />}
          {tab === "Materials" && <MaterialList courseId={course.id} />}
          {tab === "Assignments" && <AssignmentList courseId={course.id} />}
          {tab === "Tests" && <TestList courseId={course.id} />}
          {tab === "Doubts" && <CourseDoubts course={course} />}
          {tab === "Certificate" && <CourseCertificate course={course} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ═════════ tab bodies that are specific to the workspace ═════════ */
function OverviewExtras({ course }: { course: Course }) {
  const notes = announcements.filter((a) => a.course === course.id || !a.course);
  const facts = [
    ["Batch", course.batch],
    ["Tutor", course.tutor],
    ["Classmates", `${course.students} students`],
    ["Classes", `${course.lessonsTotal} live classes, all recorded`],
  ];
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Panel aria-labelledby="ann">
        <h2 id="ann" className="text-lg font-extrabold">
          Announcements
        </h2>
        <ul className="mt-3 space-y-2">
          {notes.map((a) => (
            <li key={a.id} className="rounded-2xl bg-white p-3 text-sm">
              <span className="block text-xs font-bold text-muted">
                {a.from} · {a.ago}
              </span>
              {a.text}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel aria-labelledby="batch">
        <h2 id="batch" className="text-lg font-extrabold">
          Batch details
        </h2>
        <dl className="mt-3 divide-y divide-line">
          {facts.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-muted">All times are in IST. Join opens 10 minutes before each class.</p>
      </Panel>
    </div>
  );
}

function CourseSchedule({ course }: { course: Course }) {
  const list = sessions.filter((s) => s.courseId === course.id).sort((a, b) => a.day - b.day);
  if (!list.length)
    return (
      <Panel className="text-center">
        <p className="font-bold">No classes this week</p>
        <p className="mt-1 text-sm text-muted">Catch up on recordings while you wait.</p>
      </Panel>
    );
  return (
    <ul className="space-y-3">
      {list.map((s, i) => (
        <motion.li key={s.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
          <Link
            href={`/dashboard/live/${s.id}`}
            className={`flex items-center gap-4 rounded-[28px] p-4 transition-transform hover:-translate-y-0.5 ${s.live ? "bg-ink text-white" : "bg-white/80"}`}
          >
            <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-center text-xs font-extrabold leading-tight ${s.live ? "bg-live text-white" : "bg-brand-soft text-brand-deep"}`}>
              {DAY_NAME[s.day].slice(0, 3)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{s.title}</span>
              <span className={`block text-sm ${s.live ? "text-white/65" : "text-muted"}`}>
                {DAY_NAME[s.day]} · {s.time} · {s.durationMin} min
              </span>
            </span>
            {s.live ? <LiveBadge /> : <Chip>Live class</Chip>}
          </Link>
        </motion.li>
      ))}
    </ul>
  );
}

function CourseDoubts({ course }: { course: Course }) {
  const list = threads.filter((t) => t.courseId === course.id);
  return (
    <div className="space-y-3">
      {list.map((t) => (
        <Panel key={t.id} as="article" className="!p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={t.status === "open" ? "brand" : t.status === "answered" ? "violet" : "mint"}>{t.status === "open" ? "Waiting" : t.status === "answered" ? "Answered" : "Resolved"}</Chip>
            <span className="text-xs text-muted">
              {t.topic} · {t.askedAgo}
            </span>
          </div>
          <p className="mt-2 font-bold">{t.question}</p>
          {t.replies[0] && <p className="mt-1 line-clamp-2 text-sm text-muted">{t.replies[0].name}: {t.replies[0].text}</p>}
        </Panel>
      ))}
      <Panel className="flex flex-wrap items-center justify-between gap-3">
        <span>
          <span className="block font-bold">{list.length ? "Stuck on something else?" : "No doubts yet"}</span>
          <span className="block text-sm text-muted">Ask the AI for a quick answer, or your tutor for a detailed one.</span>
        </span>
        <ButtonLink href="/dashboard/doubts" arrow>
          Ask a doubt
        </ButtonLink>
      </Panel>
    </div>
  );
}

function CourseCertificate({ course }: { course: Course }) {
  const c = certificates.find((x) => x.courseId === course.id);
  if (c?.earned)
    return (
      <Panel className="flex flex-wrap items-center justify-between gap-4 !bg-brand-soft">
        <span>
          <Chip tone="mint">Earned</Chip>
          <span className="mt-2 block text-xl font-extrabold">Certificate ready</span>
          <span className="block font-mono text-sm text-muted">{c.certId}</span>
        </span>
        <ButtonLink href="/dashboard/certificates" arrow>
          Download or share
        </ButtonLink>
      </Panel>
    );
  const needs = c && !c.earned ? c.needs : [{ label: "Classes completed", done: course.lessonsDone, of: course.lessonsTotal }];
  return (
    <Panel>
      <h2 className="text-lg font-extrabold">Unlock your certificate</h2>
      <p className="text-sm text-muted">Finish these and it is issued automatically, with a link anyone can verify.</p>
      <ul className="mt-4 space-y-4">
        {needs.map((n) => (
          <li key={n.label} className="text-sm">
            <span className="flex justify-between">
              <span className="font-semibold">{n.label}</span>
              <span className="font-bold tabular-nums">
                {n.done}/{n.of}
              </span>
            </span>
            <span className="mt-1.5 block h-2 overflow-hidden rounded-pill bg-ink/10">
              <motion.span className="block h-full rounded-pill bg-brand" initial={{ width: 0 }} animate={{ width: `${Math.min(1, n.done / n.of) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Revoked({ course }: { course: Course }) {
  return (
    <div className="mx-auto max-w-md pt-10 text-center">
      <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-blush text-3xl" aria-hidden>
        🔒
      </span>
      <h1 className="mt-5 text-3xl font-extrabold tracking-tight">You no longer have access</h1>
      <p className="mt-2 text-muted">
        Access to {course.title} ended because the payment was refunded. Your notes and certificates from other courses are safe.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <ButtonLink href={`/courses/${CATALOG_SLUG[course.id]}`} arrow>
          Enroll again
        </ButtonLink>
        <ButtonLink href="/dashboard/support" variant="ghost">
          Contact support
        </ButtonLink>
      </div>
    </div>
  );
}

/* ═════════ hero: tone card with progress ring ═════════ */
function Hero({
  course,
  modules,
  next,
  onContinue,
}: {
  course: Course;
  modules: Module[];
  next?: Lesson;
  onContinue: () => void;
}) {
  const t = toneStyles[course.tone];
  const ring = RING[course.tone];
  const Icon = ICONS[course.icon];
  const dark = course.tone === "dark";
  const pct = Math.round((course.lessonsDone / course.lessonsTotal) * 100);
  const tutor = TUTORS.find((x) => x.name === course.tutor);
  const recorded = modules
    .flatMap((m) => m.lessons)
    .filter((l) => l.done)
    .reduce((s, l) => s + recordingSecs(l.n), 0);
  const stats = [
    {
      k: `${modules.filter((m) => m.done === m.lessons.length).length}/${modules.length}`,
      v: "modules done",
    },
    { k: String(course.lessonsTotal - course.lessonsDone), v: "classes left" },
    { k: `${Math.round(recorded / 3600)}h`, v: "of recordings" },
  ];

  return (
    <motion.header
      initial={{ opacity: 0, y: 28, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={spring}
      className={`relative isolate overflow-hidden rounded-card border-[1.5px] p-5 sm:p-7 lg:col-span-8 ${t.card}`}
    >
      <motion.svg
        aria-hidden
        viewBox="0 0 200 200"
        className={`absolute -right-12 -top-10 -z-10 w-72 fill-none ${t.swirl}`}
        initial={{ rotate: -20, opacity: 0 }}
        animate={{ rotate: 0, opacity: 1 }}
        transition={{ ...spring, delay: 0.15 }}
      >
        <path
          d="M180 10c-40 30-10 70-50 90s-80-20-90 30 60 70 120 40"
          strokeWidth="22"
          strokeLinecap="round"
        />
      </motion.svg>

      <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <motion.span
              initial={{ rotate: -25, scale: 0.6 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{
                type: "spring",
                stiffness: 260,
                damping: 12,
                delay: 0.2,
              }}
              className={`grid h-12 w-12 place-items-center rounded-full ${t.chip}`}
            >
              <Icon width={24} height={24} />
            </motion.span>
            <p
              className={`text-xs font-bold uppercase tracking-wider ${t.overline}`}
            >
              {course.overline}
            </p>
          </div>
          <h1 className="mt-4 max-w-[18ch] text-[clamp(1.7rem,1.2rem+1.8vw,2.4rem)] font-extrabold leading-[1.06] tracking-[-0.03em]">
            {course.title}
          </h1>
          <p
            className={`mt-3 inline-flex items-center gap-2 rounded-pill py-1 pl-1 pr-3 text-sm font-semibold ${dark ? "bg-white/10" : "bg-white/50"}`}
          >
            {tutor && <Avatar seed={tutor.avatarSeed} size={26} ring={false} />}{" "}
            with {course.tutor}
          </p>
          <p className={`mt-2 text-sm font-semibold ${dark ? "text-white/65" : "text-ink/65"}`}>
            <CalendarIcon width={14} height={14} className="mr-1 inline" /> {course.batch}
          </p>
        </div>
        <ProgressRing
          value={pct / 100}
          size={128}
          stroke={11}
          track={ring.track}
          bar={ring.bar}
        >
          <span className="text-center leading-none">
            <span className="block text-4xl font-extrabold tracking-tight">
              {pct}
              <span className="text-lg">%</span>
            </span>
            <span
              className={`mt-1 block text-[11px] font-bold ${dark ? "text-white/60" : "text-ink/60"}`}
            >
              {course.lessonsDone}/{course.lessonsTotal} classes
            </span>
          </span>
        </ProgressRing>
      </div>

      <ul className="mt-6 grid grid-cols-3 gap-2 sm:max-w-md">
        {stats.map((s, i) => (
          <motion.li
            key={s.v}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.07 }}
            className={`rounded-[18px] px-3 py-2.5 ${dark ? "bg-white/[0.07]" : "bg-white/40"}`}
          >
            <p className="text-xl font-extrabold tracking-tight">{s.k}</p>
            <p
              className={`text-[11px] font-semibold ${dark ? "text-white/55" : "text-ink/60"}`}
            >
              {s.v}
            </p>
          </motion.li>
        ))}
      </ul>

      {next ? (
        <motion.button
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={onContinue}
          className="group mt-6 flex min-h-14 w-full items-center gap-3 rounded-pill bg-brand py-1.5 pl-1.5 pr-5 text-left font-bold text-ink shadow-[0_14px_30px_-12px_var(--color-brand-deep)] sm:w-auto"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-white transition-transform duration-300 group-hover:scale-110">
            <PlayIcon width={16} height={16} className="translate-x-[1px]" />
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-ink/60">
              Continue
            </span>
            <span className="block truncate">{next.title}</span>
          </span>
        </motion.button>
      ) : (
        <p className="mt-6 inline-flex rounded-pill bg-mint px-5 py-3 font-bold text-ink">
          Course complete. Certificate on its way 🎉
        </p>
      )}
    </motion.header>
  );
}

function ProgressRing({
  value,
  size,
  stroke,
  track,
  bar,
  children,
}: {
  value: number;
  size: number;
  stroke: number;
  track: string;
  bar: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${Math.round(value * 100)}% complete`}
    >
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-full w-full -rotate-90"
        aria-hidden
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className={track}
        />
        {value > 0 && (
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            className={bar}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: value }}
            transition={{
              duration: 1.4,
              ease: [0.22, 1, 0.36, 1],
              delay: 0.25,
            }}
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

/* ═════════ next live class: charcoal card with week strip ═════════ */
function NextClass({ course }: { course: Course }) {
  const items = Object.entries(scheduleByDay).flatMap(([d, list]) =>
    list
      .filter((c) => c.courseId === course.id)
      .map((c) => ({ ...c, day: Number(d) })),
  );
  const upcoming = items.sort((a, b) => a.day - b.day)[0];
  const classDays = new Set(items.map((c) => c.day));

  return (
    <motion.section
      initial={{ opacity: 0, y: 28, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ ...spring, delay: 0.08 }}
      className="relative flex flex-col justify-between gap-5 overflow-hidden rounded-card bg-ink p-5 text-white sm:p-6 lg:col-span-4"
      aria-labelledby="next-class"
    >
      <span
        aria-hidden
        className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-violet/25 blur-3xl"
      />
      <div className="relative">
        <div className="flex items-center justify-between">
          <h2
            id="next-class"
            className="text-xs font-bold uppercase tracking-wider text-white/55"
          >
            Next live class
          </h2>
          {upcoming?.live && <LiveBadge />}
        </div>

        {upcoming ? (
          <>
            <p className="relative mt-3 text-xl font-extrabold leading-snug">
              {upcoming.title}
            </p>
            <p className="relative mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/70">
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon width={15} height={15} className="text-brand" />{" "}
                {DAY_NAME[upcoming.day]}, {upcoming.time}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ClockIcon width={15} height={15} className="text-brand" />{" "}
                {upcoming.duration}
              </span>
            </p>
          </>
        ) : (
          <p className="relative mt-3 text-white/70">
            No live classes this week. Catch up on recordings below.
          </p>
        )}
      </div>

      {/* this week at a glance */}
      <div className="relative rounded-[22px] bg-white/[0.06] p-3">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white/45">
          This week
        </p>
        <ol className="grid grid-cols-7 gap-1">
          {WEEK.map((d, i) => {
            const on = classDays.has(i);
            return (
              <motion.li
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.04 }}
                className={`relative grid h-10 place-items-center rounded-xl text-xs font-extrabold ${on ? "bg-brand text-ink" : "text-white/35"} ${i === 0 ? "ring-[1.5px] ring-white/60" : ""}`}
                aria-label={`${DAY_NAME[i]}${on ? ": class" : ""}`}
              >
                {d}
              </motion.li>
            );
          })}
        </ol>
      </div>

      <div className="relative flex items-end justify-between gap-3">
        <div>
          <AvatarStack
            seeds={[5, 2, 8]}
            extra={course.students}
            size={32}
            dark
          />
          <p className="mt-1.5 text-[11px] text-white/50">
            Join opens 10 min before class
          </p>
        </div>
        <ArrowButton
          href={upcoming ? `/dashboard/live/${upcoming.id}` : "/dashboard/schedule"}
          label={upcoming ? "Open class room" : "Open full schedule"}
          variant="light"
          size={52}
        />
      </div>
    </motion.section>
  );
}

/* ═════════ module path: sticky list on desktop, swipe chips on mobile ═════════ */
function ModuleNav({
  modules,
  sel,
  onSelect,
}: {
  modules: Module[];
  sel: number;
  onSelect: (i: number) => void;
}) {
  const scroller = useRef<HTMLOListElement>(null);
  useEffect(() => {
    // keep the selected chip in view on mobile
    const el = scroller.current?.children[sel] as HTMLElement | undefined;
    if (
      el &&
      scroller.current &&
      scroller.current.scrollWidth > scroller.current.clientWidth
    ) {
      scroller.current.scrollTo({
        left: el.offsetLeft - 16,
        behavior: "smooth",
      });
    }
  }, [sel]);

  return (
    <nav aria-label="Modules" className="min-w-0 lg:sticky lg:top-6">
      <p className="mb-3 hidden px-1 text-xs font-bold uppercase tracking-wider text-muted lg:block">
        Your path
      </p>
      <ol
        ref={scroller}
        className="no-scrollbar relative -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:px-0"
      >
        {modules.map((m, i) => {
          const on = i === sel;
          const complete = m.done === m.lessons.length;
          return (
            <li key={m.title} className="relative shrink-0 snap-start">
              {/* connector between steps (desktop) */}
              {i < modules.length - 1 && (
                <span
                  aria-hidden
                  className={`absolute left-[33px] top-[54px] hidden h-[calc(100%-36px)] w-0.5 lg:block ${complete ? "bg-ink/70" : "bg-ink/10"}`}
                />
              )}
              <button
                onClick={() => onSelect(i)}
                aria-current={on ? "step" : undefined}
                className={`relative flex min-h-14 w-full items-center gap-3 rounded-pill py-2 pl-2 pr-4 text-left transition-colors lg:pr-3 ${on ? "text-white" : "bg-white/70 hover:bg-white lg:bg-transparent lg:hover:bg-white/70"}`}
              >
                {on && (
                  <motion.span
                    layoutId="module-pill"
                    className="absolute inset-0 rounded-pill bg-ink shadow-lift"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative">
                  <MiniRing
                    done={m.done}
                    total={m.lessons.length}
                    active={on}
                    index={i}
                  />
                </span>
                <span className="relative min-w-0">
                  <span className="block max-w-[10rem] truncate text-sm font-bold lg:max-w-none">
                    {m.title}
                  </span>
                  <span
                    className={`block text-[11px] font-semibold ${on ? "text-white/60" : "text-muted"}`}
                  >
                    {complete
                      ? "Completed"
                      : `${m.done} of ${m.lessons.length} done`}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function MiniRing({
  done,
  total,
  active,
  index,
}: {
  done: number;
  total: number;
  active: boolean;
  index: number;
}) {
  const complete = done === total;
  if (complete)
    return (
      <span className="grid h-10 w-10 place-items-center rounded-full bg-mint text-ink">
        <CheckIcon width={18} height={18} strokeWidth={3} />
      </span>
    );
  return (
    <ProgressRing
      value={done / total}
      size={40}
      stroke={4}
      track={active ? "stroke-white/15" : "stroke-ink/10"}
      bar="stroke-brand"
    >
      <span
        className={`text-xs font-extrabold ${active ? "text-white" : "text-ink/70"}`}
      >
        {String(index + 1).padStart(2, "0")}
      </span>
    </ProgressRing>
  );
}

/* ═════════ selected module: classes on a timeline ═════════ */
function ModulePanel({
  module,
  index,
  nextN,
  flash,
}: {
  module: Module;
  index: number;
  nextN?: number;
  flash: number;
}) {
  const pct = Math.round((module.done / module.lessons.length) * 100);
  return (
    <section
      aria-labelledby="module-title"
      className="min-w-0 rounded-card border-[1.5px] border-white bg-white/60 p-3 backdrop-blur sm:p-5"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <header className="flex items-end justify-between gap-4 px-2 pb-4 pt-1">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-deep">
                Module {String(index + 1).padStart(2, "0")}
              </p>
              <h2
                id="module-title"
                className="mt-1 text-2xl font-extrabold tracking-tight"
              >
                {module.title}
              </h2>
            </div>
            <div className="w-28 shrink-0 text-right sm:w-36">
              <p className="text-sm font-extrabold tabular-nums">
                {module.done}/{module.lessons.length}
              </p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-pill bg-ink/10">
                <motion.div
                  className="h-full rounded-pill bg-brand"
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{
                    type: "spring",
                    stiffness: 60,
                    damping: 15,
                    delay: 0.15,
                  }}
                />
              </div>
            </div>
          </header>

          <motion.ol
            className="relative space-y-2.5"
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: {
                transition: { staggerChildren: 0.06, delayChildren: 0.08 },
              },
            }}
          >
            {/* timeline through the play buttons */}
            <span
              aria-hidden
              className="absolute bottom-8 left-[35px] top-8 w-0.5 rounded-pill bg-ink/10 sm:left-[39px]"
            />
            {module.lessons.map((l) => (
              <LessonRow
                key={l.n}
                lesson={l}
                isNext={l.n === nextN}
                flash={l.n === nextN ? flash : 0}
              />
            ))}
          </motion.ol>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

function LessonRow({
  lesson,
  isNext,
  flash,
}: {
  lesson: Lesson;
  isNext: boolean;
  flash: number;
}) {
  const { n, title, done } = lesson;
  const state = done ? "done" : isNext ? "next" : "soon";
  const row = {
    done: "border-white bg-white hover:shadow-soft",
    next: "border-ink bg-ink text-white shadow-[0_18px_40px_-20px_rgb(43_45_51/0.7)]",
    soon: "border-dashed border-ink/15 bg-white/40",
  }[state];
  const dot = {
    done: "bg-ink text-white",
    next: "bg-brand text-ink",
    soon: "border-[1.5px] border-dashed border-ink/20 bg-app text-ink/40",
  }[state];

  return (
    <motion.li
      id={`lesson-${n}`}
      variants={{
        hidden: { opacity: 0, y: 16, scale: 0.98 },
        show: { opacity: 1, y: 0, scale: 1 },
      }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      className={`group relative flex scroll-mt-24 items-center gap-3 rounded-pill border-[1.5px] p-1.5 pr-4 transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 sm:gap-4 sm:p-2 sm:pr-5 ${row}`}
    >
      {/* a quick bounce when "Continue" brings you here */}
      {flash > 0 && (
        <motion.span
          key={flash}
          aria-hidden
          className="absolute inset-0 rounded-pill ring-4 ring-brand"
          initial={{ opacity: 1, scale: 1 }}
          animate={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 1.1, delay: 0.35 }}
        />
      )}
      <span
        className={`relative grid h-14 w-14 shrink-0 place-items-center rounded-full transition-transform duration-300 group-hover:scale-105 sm:h-[60px] sm:w-[60px] ${dot}`}
        aria-hidden
      >
        {state === "next" && (
          <span className="absolute inset-0 animate-ping rounded-full bg-brand/40 [animation-duration:2.2s]" />
        )}
        {state === "soon" ? (
          <CalendarIcon width={20} height={20} />
        ) : (
          <PlayIcon
            width={18}
            height={18}
            className="relative translate-x-[1px]"
          />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span
          className={`block truncate text-[15px] font-bold sm:text-base ${state === "soon" ? "text-ink/70" : ""}`}
        >
          {title}
        </span>
        <span
          className={`mt-0.5 flex items-center gap-1.5 truncate text-xs ${state === "next" ? "text-white/60" : "text-muted"}`}
        >
          <span className="tabular-nums">
            Class {String(n).padStart(2, "0")}
          </span>
          <span aria-hidden>·</span>
          {done ? (
            <span className="inline-flex items-center gap-1 font-semibold text-success">
              <CheckIcon width={12} height={12} strokeWidth={3} /> Watched
            </span>
          ) : state === "next" ? (
            <span className="font-semibold text-brand">Up next</span>
          ) : (
            <span>Live class</span>
          )}
        </span>
      </span>

      <span
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-pill px-3 py-1.5 text-xs font-bold tabular-nums sm:text-sm ${
          state === "next"
            ? "bg-white/10"
            : state === "done"
              ? "bg-app"
              : "text-muted"
        }`}
      >
        {done ? (
          <VideoIcon width={14} height={14} className="text-muted" />
        ) : (
          <ClockIcon
            width={14}
            height={14}
            className={state === "next" ? "text-brand" : ""}
          />
        )}
        {done ? clock(recordingSecs(n)) : "60 min"}
      </span>
    </motion.li>
  );
}
