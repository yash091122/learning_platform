"use client";

import { Liquid } from "@/components/liquid-glass";
import Link from "next/link";
import { motion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  AwardIcon,
  BookIcon,
  CalendarIcon,
  ChatIcon,
  CheckIcon,
  ChecklistIcon,
  ChevronRight,
  FileIcon,
  PlayIcon,
  TargetIcon,
  VideoIcon,
} from "@/components/icons";
import { Glass } from "@/components/glass";
import { ButtonLink } from "@/components/kit";
import { ParallaxStage } from "@/components/motion";
import { Heads, ITEM, Rows, SPRING, Stage, StageRed, StageSteps, StageTitle, StageView, type StageTab } from "@/components/stage";
import { AssignmentList } from "@/components/student/assignments";
import { Bar, Chip } from "@/components/student/kit";
import { MaterialList } from "@/components/student/materials";
import { RecordingList } from "@/components/student/recordings";
import { ReviewPrompt } from "@/components/student/review";
import { TestList } from "@/components/student/tests";
import { Avatar, AvatarStack, LiveBadge } from "@/components/ui";
import { TUTORS } from "@/lib/catalog";
import { scheduleByDay, type Course } from "@/lib/data";
import { announcements, CATALOG_SLUG, certificates, sessions, threads } from "@/lib/student";

const WEEK = ["M", "T", "W", "T", "F", "S", "S"]; // scheduleByDay keys: 0 = today (Mon) … 6 = Sun
const DAY_NAME = ["Today", "Tomorrow", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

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

/* `null` is the course's own drawing */
const TABS = [
  { id: "overview", label: "Overview", title: "Your path", Icon: BookIcon, art: null, tilt: -10 },
  { id: "schedule", label: "Schedule", title: "Your classes", Icon: CalendarIcon, art: "calendar", tilt: 9 },
  { id: "recordings", label: "Recordings", title: "Watch again", Icon: VideoIcon, art: "camera", tilt: -7 },
  { id: "materials", label: "Materials", title: "Notes and files", Icon: FileIcon, art: "pencil", tilt: 12 },
  { id: "assignments", label: "Assignments", title: "Your assignments", Icon: ChecklistIcon, art: "clipboard", tilt: -9 },
  { id: "tests", label: "Tests", title: "Your tests", Icon: TargetIcon, art: "magnifier", tilt: 8 },
  { id: "doubts", label: "Doubts", title: "Your doubts", Icon: ChatIcon, art: "question", tilt: -12 },
  { id: "certificate", label: "Certificate", title: "Your certificate", Icon: AwardIcon, art: "trophy", tilt: 10 },
] as const satisfies readonly StageTab[];
type Tab = (typeof TABS)[number]["id"];

export function CourseWorkspace({ course }: { course: Course }) {
  // access can be removed after a refund or a policy issue (the API returns 403 with a reason)
  if (useSearchParams().get("state") === "revoked") return <Revoked course={course} />;
  return <Workspace course={course} />;
}

function Workspace({ course }: { course: Course }) {
  // number every lesson so we know which are done and which is next
  let n = 0;
  const modules: Module[] = course.modules.map((m) => {
    const lessons = m.lessons.map((title) => ({ title, n: ++n, done: n <= course.lessonsDone }));
    return { title: m.title, lessons, done: lessons.filter((l) => l.done).length };
  });
  const next = modules.flatMap((m) => m.lessons).find((l) => !l.done);
  const nextModule = Math.max(0, modules.findIndex((m) => m.lessons.some((l) => !l.done)));
  const [open, setOpen] = useState(nextModule);
  const [flash, setFlash] = useState(0);
  const [tab, setTab] = useState<Tab>("overview");
  const view = TABS.find((t) => t.id === tab)!;

  const continueNext = () => {
    if (!next) return;
    setTab("overview");
    setOpen(nextModule);
    setFlash((f) => f + 1);
    // after the view and its row have opened
    setTimeout(() => document.getElementById(`lesson-${next.n}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 520);
  };

  return (
    <>
      <Stage category={course.category} className="stage-app">
        <ParallaxStage className="relative">
          <div className="grid grid-cols-[minmax(0,1fr)] xl:grid-cols-[calc(var(--left)+clamp(23rem,30vw,28rem))_minmax(0,1fr)]">
            <div className="relative flex flex-col xl:sticky xl:top-0 xl:h-[clamp(700px,100dvh,940px)]">
              <StageRed index={TABS.indexOf(view)} view={view} cover={course.cover} wide="xl">
                <About course={course} modules={modules} next={next} onContinue={continueNext} />
              </StageRed>
              <NextClass course={course} className="mx-4 mt-1 sm:mx-6 lg:ml-[calc(var(--left)-0.5rem)] lg:mr-[calc(var(--right)-0.5rem)] xl:hidden" />
              <StageSteps
                tabs={TABS}
                value={tab}
                onSelect={setTab}
                className="grid grid-cols-4 gap-y-1 sm:flex sm:justify-between xl:grid xl:!pr-6 xl:pb-6"
              />
            </div>

            <div className="stage-view min-w-0 pb-10 pt-4 xl:pb-36 xl:pt-[clamp(3rem,9dvh,5.5rem)]">
              <StageView
                view={view}
                aside={
                  <span className="shrink-0 pt-1" title={`${course.students} classmates`}>
                    <AvatarStack seeds={[5, 2, 8]} extra={course.students} size={36} />
                  </span>
                }
              >
                {tab === "overview" && <Path course={course} modules={modules} open={open} onOpen={setOpen} nextN={next?.n} flash={flash} />}
                {tab === "schedule" && <Schedule course={course} />}
                {tab === "recordings" && <Flat><RecordingList courseId={course.id} /></Flat>}
                {tab === "materials" && <Flat><MaterialList courseId={course.id} /></Flat>}
                {tab === "assignments" && <Flat><AssignmentList courseId={course.id} /></Flat>}
                {tab === "tests" && <Flat><TestList courseId={course.id} /></Flat>}
                {tab === "doubts" && <Doubts course={course} />}
                {tab === "certificate" && <Certificate course={course} />}
              </StageView>
            </div>
          </div>

          {/* floats at the foot of the screen until the course ends */}
          <div className="pointer-events-none sticky bottom-5 z-20 -mt-24 hidden justify-end pb-4 pr-[var(--right)] xl:flex">
            <NextClass course={course} className="pointer-events-auto" />
          </div>
        </ParallaxStage>
      </Stage>
      {course.status !== "upcoming" && (
        <div className="mt-6">
          <ReviewPrompt courseId={course.id} title={course.title} attended={course.lessonsDone / course.lessonsTotal} />
        </div>
      )}
    </>
  );
}

/* ═════════ on the red: which course, how far, and what is next ═════════ */
function About({ course, modules, next, onContinue }: { course: Course; modules: Module[]; next?: Lesson; onContinue: () => void }) {
  const share = course.lessonsDone / course.lessonsTotal;
  const tutor = TUTORS.find((x) => x.name === course.tutor);
  const recorded = modules
    .flatMap((m) => m.lessons)
    .filter((l) => l.done)
    .reduce((s, l) => s + recordingSecs(l.n), 0);
  return (
    <>
      <Link href="/dashboard/courses" className="group -ml-1 inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:underline">
        <ArrowLeft width={18} height={18} className="transition-transform group-hover:-translate-x-1" /> My courses
      </Link>
      <p className="mt-3 text-xs font-bold uppercase tracking-wider">{course.overline}</p>
      <div className="[&>h1]:mt-2">
        <StageTitle text={course.title} />
      </div>
      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.45 }}>
        <p className="mt-4 flex items-center gap-2.5 text-sm font-semibold">
          {tutor && <Avatar seed={tutor.avatarSeed} size={36} ring={false} />}
          <span className="leading-snug">
            with {course.tutor}
            <span className="block">{course.batch}</span>
          </span>
        </p>
        <div className="mt-5 flex items-center gap-4">
          <ProgressRing value={share} size={92} stroke={8} track="stroke-current/25" bar="stroke-current">
            <span className="text-2xl font-bold tracking-tight">
              {Math.round(share * 100)}
              <span className="text-sm">%</span>
            </span>
          </ProgressRing>
          <ul className="space-y-0.5 text-sm font-semibold">
            <li>
              {course.lessonsDone}/{course.lessonsTotal} classes
            </li>
            <li>
              {modules.filter((m) => m.done === m.lessons.length).length}/{modules.length} modules done
            </li>
            <li>{course.lessonsTotal - course.lessonsDone} classes left</li>
            <li>{Math.round(recorded / 3600)}h of recordings</li>
          </ul>
        </div>
        {next ? (
          <button onClick={onContinue} className="group mt-5 flex min-h-14 max-w-[17rem] items-center gap-3 rounded-pill bg-white py-1.5 pl-1.5 pr-5 text-left font-bold text-ink">
            <Liquid clear />
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-press text-white transition-transform duration-300 group-hover:scale-110">
              <PlayIcon width={16} height={16} className="translate-x-[1px]" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-xs font-semibold text-muted">Continue</span>
              <span className="block truncate">{next.title}</span>
            </span>
          </button>
        ) : (
          <p className="mt-5 inline-flex max-w-[17rem] rounded-[24px] bg-white px-5 py-3 font-bold text-ink">Course complete. Certificate on its way 🎉</p>
        )}
      </motion.div>
    </>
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

/* ═════════ next live class: the floating bar (in the page on phones and tablets, whose bottom bar is there already) ═════════ */
function NextClass({ course, className = "" }: { course: Course; className?: string }) {
  const c = Object.entries(scheduleByDay)
    .flatMap(([d, list]) => list.filter((x) => x.courseId === course.id).map((x) => ({ ...x, day: Number(d) })))
    .sort((a, b) => a.day - b.day)[0];
  return (
    <motion.section
      aria-label="Next live class"
      initial={{ y: 60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ ...SPRING, delay: 0.5 }}
      className={`wob dock relative flex items-center gap-3 rounded-pill p-2 pl-6 ${className}`}
    >
      <Glass tone="liquid" most={40} />
      <div className="min-w-0 flex-1 leading-snug xl:max-w-[17rem]">
        <p className="flex items-center gap-2 text-xs font-semibold text-muted">
          {c?.live ? <LiveBadge /> : <span className="shrink-0">Next</span>}
          {c && (
            <span className="truncate">
              {DAY_NAME[c.day]}, {c.time}
              <span className="hidden sm:inline"> · {c.duration}</span>
            </span>
          )}
        </p>
        <p className="truncate font-semibold">{c ? c.title : "No live classes this week"}</p>
      </div>
      <ButtonLink href={c ? `/dashboard/live/${c.id}` : "/dashboard/schedule"} variant={c?.live ? "primary" : "dark"} arrow className="shrink-0 !px-5">
        {c?.live ? "Join" : c ? "Open" : "Schedule"}
      </ButtonLink>
    </motion.section>
  );
}

/* ═════════ views ═════════ */
/* a list that has its own page, laid open here */
function Flat({ children }: { children: ReactNode }) {
  return (
    <motion.div variants={ITEM} className="stage-pad stage-flat">
      {children}
    </motion.div>
  );
}

function Path({ course, modules, open, onOpen, nextN, flash }: { course: Course; modules: Module[]; open: number; onOpen: (i: number) => void; nextN?: number; flash: number }) {
  const notes = announcements.filter((a) => a.course === course.id || !a.course);
  const facts = [
    ["Batch", course.batch],
    ["Tutor", course.tutor],
    ["Classmates", `${course.students} students`],
    ["Classes", `${course.lessonsTotal} live classes, all recorded`],
  ];
  return (
    <>
      <Heads left={`${modules.length} modules`} right={`${course.lessonsTotal} classes`} />
      <Rows
        open={open}
        onOpen={onOpen}
        items={modules.map((m, i) => ({
          title: m.title,
          meta: m.done === m.lessons.length ? "Completed" : `${m.done} of ${m.lessons.length} done`,
          lead: <MiniRing done={m.done} total={m.lessons.length} index={i} />,
          body: (
            <ol>
              {m.lessons.map((l) => (
                <LessonRow key={l.n} lesson={l} isNext={l.n === nextN} flash={l.n === nextN ? flash : 0} />
              ))}
            </ol>
          ),
        }))}
      />
      <motion.section variants={ITEM} className="stage-pad pt-9" aria-labelledby="ann">
        <h3 id="ann" className="text-xl !font-semibold">
          Announcements
        </h3>
        <ul className="mt-4 space-y-4">
          {notes.map((a) => (
            <li key={a.id} className="border-l-2 border-brand pl-4 text-[15px]">
              <span className="block text-xs font-semibold text-muted">
                {a.from} · {a.ago}
              </span>
              {a.text}
            </li>
          ))}
        </ul>
      </motion.section>
      <motion.section variants={ITEM} className="stage-pad pt-9" aria-labelledby="batch">
        <h3 id="batch" className="text-xl !font-semibold">
          Batch details
        </h3>
        <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {facts.map(([k, v]) => (
            <div key={k} className="leading-snug">
              <dt className="text-sm text-muted">{k}</dt>
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-muted">All times are in IST. Join opens 10 minutes before each class.</p>
      </motion.section>
    </>
  );
}

function MiniRing({
  done,
  total,
  index,
}: {
  done: number;
  total: number;
  index: number;
}) {
  const complete = done === total;
  if (complete)
    return (
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mint text-ink">
        <CheckIcon width={18} height={18} strokeWidth={3} />
      </span>
    );
  return (
    <ProgressRing
      value={done / total}
      size={40}
      stroke={4}
      track="stroke-ink/10"
      bar="stroke-brand"
    >
      <span
        className="text-xs font-bold text-ink/70"
      >
        {String(index + 1).padStart(2, "0")}
      </span>
    </ProgressRing>
  );
}

function LessonRow({ lesson: { n, title, done }, isNext, flash }: { lesson: Lesson; isNext: boolean; flash: number }) {
  return (
    <li id={`lesson-${n}`} className={`relative flex min-h-[60px] scroll-mt-24 items-center gap-3 rounded-[22px] py-2 ${isNext ? "my-1 bg-white pl-2.5 pr-4" : ""}`}>
      {/* a quick bounce when "Continue" brings you here */}
      {flash > 0 && (
        <motion.span
          key={flash}
          aria-hidden
          className="absolute inset-0 rounded-[22px] ring-4 ring-inset ring-brand"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.1, delay: 0.6 }}
        />
      )}
      <span aria-hidden className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${isNext ? "bg-press text-white" : done ? "bg-ink text-white" : "border-[1.5px] border-dashed border-ink/30 text-muted"}`}>
        {done || isNext ? <PlayIcon width={14} height={14} className="translate-x-[1px]" /> : <CalendarIcon width={16} height={16} />}
      </span>
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block font-semibold text-ink">{title}</span>
        <span className="flex items-center gap-1.5 text-xs text-muted">
          Class {String(n).padStart(2, "0")} ·
          {done ? (
            <span className="inline-flex items-center gap-1 font-semibold text-success">
              <CheckIcon width={12} height={12} strokeWidth={3} /> Watched
            </span>
          ) : (
            <span className={isNext ? "font-semibold text-brand-deep" : ""}>{isNext ? "Up next" : "Live class"}</span>
          )}
        </span>
      </span>
      <span className="shrink-0 text-sm tabular-nums text-muted">{done ? clock(recordingSecs(n)) : "60 min"}</span>
    </li>
  );
}

function Schedule({ course }: { course: Course }) {
  const list = sessions.filter((s) => s.courseId === course.id).sort((a, b) => a.day - b.day);
  const days = new Set(list.map((s) => s.day));
  return (
    <>
      <motion.ol variants={ITEM} className="stage-pad grid grid-cols-7 gap-1 pb-7" aria-label="This week">
        {WEEK.map((d, i) => (
          <li
            key={i}
            aria-label={`${DAY_NAME[i]}${days.has(i) ? ": class" : ""}`}
            className={`mx-auto grid h-10 w-10 place-items-center rounded-full text-sm font-bold ${days.has(i) ? "bg-press text-white" : "text-muted"} ${i === 0 ? "outline-2 outline-offset-2 outline-ink" : ""}`}
          >
            {d}
          </li>
        ))}
      </motion.ol>
      {list.map((s) => (
        <motion.div key={s.id} variants={ITEM} className="stage-pad stage-row">
          <Link href={`/dashboard/live/${s.id}`} className="group flex min-h-[80px] items-center gap-4 py-3">
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block text-[17px] font-medium">{s.title}</span>
              <span className="block text-sm text-muted">
                {DAY_NAME[s.day]} · {s.time} · {s.durationMin} min
              </span>
            </span>
            {s.live && <LiveBadge />}
            <ChevronRight width={20} height={20} className="shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </motion.div>
      ))}
      {!list.length && (
        <motion.div variants={ITEM} className="stage-pad">
          <p className="font-semibold">No classes this week</p>
          <p className="mt-1 text-sm text-muted">Catch up on recordings while you wait.</p>
        </motion.div>
      )}
    </>
  );
}

function Doubts({ course }: { course: Course }) {
  const list = threads.filter((t) => t.courseId === course.id);
  return (
    <>
      {list.map((t) => (
        <motion.article key={t.id} variants={ITEM} className="stage-pad stage-row py-5">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={t.status === "open" ? "brand" : t.status === "answered" ? "violet" : "mint"}>{t.status === "open" ? "Waiting" : t.status === "answered" ? "Answered" : "Resolved"}</Chip>
            <span className="text-xs text-muted">
              {t.topic} · {t.askedAgo}
            </span>
          </div>
          <p className="mt-2 text-[17px] font-medium leading-snug">{t.question}</p>
          {t.replies[0] && (
            <p className="mt-1 line-clamp-2 text-sm text-muted">
              {t.replies[0].name}: {t.replies[0].text}
            </p>
          )}
        </motion.article>
      ))}
      <motion.div variants={ITEM} className="stage-pad pt-7">
        <p className="font-semibold">{list.length ? "Stuck on something else?" : "No doubts yet"}</p>
        <p className="mb-4 mt-1 text-sm text-muted">Ask the AI for a quick answer, or your tutor for a detailed one.</p>
        <ButtonLink href="/dashboard/doubts" variant="dark" arrow>
          Ask a doubt
        </ButtonLink>
      </motion.div>
    </>
  );
}

function Certificate({ course }: { course: Course }) {
  const c = certificates.find((x) => x.courseId === course.id);
  if (c?.earned)
    return (
      <motion.div variants={ITEM} className="stage-pad">
        <Chip tone="mint">Earned</Chip>
        <p className="mt-3 text-xl font-semibold">Certificate ready</p>
        <p className="mb-5 font-mono text-sm text-muted">{c.certId}</p>
        <ButtonLink href="/dashboard/certificates" arrow>
          Download or share
        </ButtonLink>
      </motion.div>
    );
  const needs = c && !c.earned ? c.needs : [{ label: "Classes completed", done: course.lessonsDone, of: course.lessonsTotal }];
  return (
    <>
      <motion.p variants={ITEM} className="stage-pad pb-5 text-muted">
        Finish these and it is issued automatically, with a link anyone can verify.
      </motion.p>
      {needs.map((x) => (
        <motion.div key={x.label} variants={ITEM} className="stage-pad stage-row py-5">
          <p className="mb-2.5 flex justify-between text-[17px] font-medium">
            {x.label}
            <span className="tabular-nums">
              {x.done}/{x.of}
            </span>
          </p>
          <Bar value={Math.min(1, x.done / x.of)} label={x.label} />
        </motion.div>
      ))}
    </>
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
