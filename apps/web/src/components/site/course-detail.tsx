"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import {
  getTutor,
  HOME_FAQ,
  lectureCount,
  totalMinutes,
  type Batch,
  type Course,
} from "@/lib/catalog";
import { CONTACT, istTime, rupees, shortDate } from "@/lib/site";
import {
  CalendarIcon,
  ChatIcon,
  CheckIcon,
  ClockIcon,
  GlobeIcon,
  HeartIcon,
  PlayIcon,
  ShareIcon,
  StarIcon,
  UsersIcon,
  VideoIcon,
} from "../icons";
import { Avatar } from "../ui";
import {
  Accordion,
  Button,
  DayPills,
  Dialog,
  Field,
  HandNote,
  SeatsBar,
  Stars,
  useToast,
} from "../kit";
import { DemoModal } from "./landing";
import { COURSE_ICONS } from "./course-tile";
import { ShareSheet } from "../share";

/* read ?tab= without forcing the page behind a Suspense boundary */
const subscribeUrl = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
};
function useUrlTab() {
  return useSyncExternalStore(
    subscribeUrl,
    () => new URLSearchParams(location.search).get("tab"),
    () => null,
  );
}

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "syllabus", label: "Syllabus" },
  { id: "batches", label: "Batches" },
  { id: "reviews", label: "Reviews" },
  { id: "faq", label: "FAQ" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const HERO_TONE = {
  dark: "bg-ink text-white border-ink",
  violet: "bg-violet border-violet-deep",
  peach: "bg-brand border-brand-deep",
  mint: "bg-mint border-success",
} as const;

export function CourseDetail({ course }: { course: Course }) {
  const tutor = getTutor(course.tutor)!;
  const urlTab = useUrlTab() as Tab | null;
  const [picked, setPicked] = useState<Tab | null>(null);
  const tab: Tab =
    picked ??
    (urlTab && TABS.some((t) => t.id === urlTab) ? urlTab : "overview");
  const [picker, setPicker] = useState<string | null>(null); // preselected batch id, "" = none
  const [demo, setDemo] = useState(false);
  const open = course.batches.filter((b) => b.seatsLeft > 0);
  const allFull = open.length === 0;
  const Icon = COURSE_ICONS[course.icon];
  const dark = course.tone === "dark";

  const selectTab = (t: Tab) => {
    setPicked(t);
    history.replaceState(null, "", `?tab=${t}`);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pb-28 pt-4 sm:px-8 lg:pb-0">
      <nav aria-label="Breadcrumb" className="text-sm font-semibold text-muted">
        <Link href="/courses" className="hover:text-ink">
          Courses
        </Link>
        <span className="mx-2">/</span>
        <Link
          href={`/courses?category=${encodeURIComponent(course.category)}`}
          className="hover:text-ink"
        >
          {course.category}
        </Link>
      </nav>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {/* hero */}
          <motion.header
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 120, damping: 18 }}
            className={`relative overflow-hidden rounded-[36px] border-[1.5px] p-6 sm:p-9 ${HERO_TONE[course.tone]}`}
          >
            <motion.span
              aria-hidden
              initial={{ rotate: -30, scale: 0.6, opacity: 0 }}
              animate={{ rotate: -8, scale: 1, opacity: 1 }}
              transition={{
                type: "spring",
                stiffness: 140,
                damping: 12,
                delay: 0.25,
              }}
              className={`absolute -right-6 -top-6 grid h-40 w-40 place-items-center rounded-[40px] sm:h-52 sm:w-52 ${dark ? "bg-white/5 text-brand" : "bg-white/30 text-ink/70"}`}
            >
              <Icon width={72} height={72} />
            </motion.span>
            <div className="relative">
              <ul className="flex flex-wrap gap-2 text-xs font-bold">
                {[course.category, course.level, course.language].map((t) => (
                  <li
                    key={t}
                    className={`rounded-pill px-3 py-1 ${dark ? "bg-white/10" : "bg-white/70"}`}
                  >
                    {t}
                  </li>
                ))}
              </ul>
              <h1 className="mt-4 max-w-xl text-[clamp(2rem,1.4rem+2.6vw,3.3rem)] font-extrabold leading-[1.04] tracking-[-0.04em]">
                {course.title}
              </h1>
              <p
                className={`mt-3 max-w-lg text-lg ${dark ? "text-white/75" : "text-ink/75"}`}
              >
                {course.short}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <StarIcon width={16} height={16} className="text-butter" />
                  {course.rating}{" "}
                  <span className={dark ? "text-white/60" : "text-ink/60"}>
                    ({course.reviewCount} reviews)
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <UsersIcon width={16} height={16} />{" "}
                  {course.students.toLocaleString("en-IN")} students
                </span>
                <Link
                  href={`/tutors/${tutor.slug}`}
                  className={`inline-flex items-center gap-2 rounded-pill py-1 pl-1 pr-3 transition-colors ${dark ? "bg-white/10 hover:bg-white/20" : "bg-white/70 hover:bg-white"}`}
                >
                  <Avatar seed={tutor.avatarSeed} size={26} ring={false} />{" "}
                  {tutor.name}
                </Link>
              </div>
              <button
                onClick={() => setDemo(true)}
                className={`mt-6 inline-flex min-h-12 items-center gap-3 rounded-pill py-1.5 pl-1.5 pr-5 font-bold transition-transform hover:scale-[1.03] ${dark ? "bg-white text-ink" : "bg-ink text-white"}`}
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-brand text-ink">
                  <PlayIcon width={14} height={14} />
                </span>
                Watch a demo class
              </button>
            </div>
          </motion.header>

          {/* quick facts */}
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                icon: VideoIcon,
                k: `${lectureCount(course)} live classes`,
                v: `${Math.round(totalMinutes(course) / 60)} hours`,
              },
              {
                icon: CalendarIcon,
                k: `${course.batches[0]?.weeks ?? 8} weeks`,
                v: "fixed weekly days",
              },
              { icon: ClockIcon, k: "Recordings", v: "12 months access" },
              { icon: GlobeIcon, k: course.language, v: "teaching language" },
            ].map((f, i) => (
              <motion.li
                key={f.k}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.06 }}
                className="rounded-[22px] border-[1.5px] border-white bg-white/75 p-4"
              >
                <f.icon width={20} height={20} className="text-brand-deep" />
                <p className="mt-2 font-extrabold leading-tight">{f.k}</p>
                <p className="text-xs text-muted">{f.v}</p>
              </motion.li>
            ))}
          </ul>

          {/* tabs */}
          <div
            role="tablist"
            aria-label="Course details"
            className="no-scrollbar sticky top-[84px] z-20 -mx-5 mt-8 flex gap-1 overflow-x-auto bg-app/80 px-5 py-2 backdrop-blur-md sm:mx-0 sm:rounded-pill sm:px-2"
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`panel-${t.id}`}
                onClick={() => selectTab(t.id)}
                className={`relative min-h-11 shrink-0 rounded-pill px-4 text-[15px] font-bold transition-colors ${tab === t.id ? "text-white" : "text-ink/65 hover:text-ink"}`}
              >
                {tab === t.id && (
                  <motion.span
                    layoutId="course-tab"
                    className="absolute inset-0 rounded-pill bg-ink"
                    transition={{ type: "spring", stiffness: 400, damping: 34 }}
                  />
                )}
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              id={`panel-${tab}`}
              role="tabpanel"
              aria-labelledby={`tab-${tab}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="mt-6"
            >
              {tab === "overview" && <Overview course={course} />}
              {tab === "syllabus" && <Syllabus course={course} />}
              {tab === "batches" && (
                <Batches course={course} onPick={(id) => setPicker(id)} />
              )}
              {tab === "reviews" && <Reviews course={course} />}
              {tab === "faq" && <Accordion items={HOME_FAQ.slice(0, 5)} />}
            </motion.div>
          </AnimatePresence>
        </div>

        <aside className="hidden lg:block">
          <PriceBox
            course={course}
            allFull={allFull}
            onEnroll={() => setPicker("")}
          />
        </aside>
      </div>

      {/* mobile sticky bar */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 pt-3 backdrop-blur-lg lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3 pb-3">
          <p className="flex-1 leading-tight">
            <span className="block text-xl font-extrabold">
              {rupees(course.pricePaise)}
            </span>
            <span className="text-xs text-muted line-through">
              {rupees(course.mrpPaise)}
            </span>
            <span className="ml-1.5 text-xs font-semibold text-muted">
              incl. GST
            </span>
          </p>
          <Button onClick={() => setPicker("")}>
            {allFull ? "Join waitlist" : "Enroll now"}
          </Button>
        </div>
      </div>

      <BatchPicker
        course={course}
        open={picker !== null}
        initial={picker ?? ""}
        onClose={() => setPicker(null)}
      />
      <DemoModal open={demo} onClose={() => setDemo(false)} />
    </div>
  );
}

/* ───────── panels ───────── */
function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[28px] border-[1.5px] border-white bg-white/75 p-6">
      <h2 className="text-lg font-extrabold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}
function Ticks({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((x) => (
        <li key={x} className="flex items-start gap-3 text-[15px]">
          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-mint">
            <CheckIcon width={13} height={13} strokeWidth={3} />
          </span>
          {x}
        </li>
      ))}
    </ul>
  );
}

function Overview({ course }: { course: Course }) {
  const tutor = getTutor(course.tutor)!;
  return (
    <div className="space-y-4">
      <Block title="What you will learn">
        <Ticks items={course.learn} />
      </Block>
      <div className="grid gap-4 md:grid-cols-2">
        <Block title="Who it is for">
          <ul className="list-inside list-disc space-y-2 text-[15px] text-ink/80 marker:text-brand">
            {course.forWho.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Block>
        <Block title="Before you start">
          <ul className="list-inside list-disc space-y-2 text-[15px] text-ink/80 marker:text-violet">
            {course.prereqs.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Block>
      </div>
      <section className="relative rounded-[28px] bg-ink p-6 text-white">
        <p className="font-hand text-2xl text-brand">by the end</p>
        <ul className="mt-3 space-y-2">
          {course.outcomes.map((o) => (
            <li key={o} className="flex gap-3 text-[15px]">
              <span className="text-brand">✦</span> {o}
            </li>
          ))}
        </ul>
      </section>
      <Link
        href={`/tutors/${tutor.slug}`}
        className="group flex items-center gap-4 rounded-[28px] border-[1.5px] border-white bg-white/75 p-5 transition-colors hover:border-ink/20"
      >
        <Avatar seed={tutor.avatarSeed} size={64} ring={false} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">
            Your tutor
          </p>
          <p className="text-lg font-extrabold">{tutor.name}</p>
          <p className="truncate text-sm text-muted">
            {tutor.background.join(" · ")}
          </p>
        </div>
        <span className="hidden font-bold text-brand-deep group-hover:underline sm:block">
          Profile →
        </span>
      </Link>
    </div>
  );
}

function Syllabus({ course }: { course: Course }) {
  return (
    <div>
      <p className="mb-4 text-sm font-semibold text-muted">
        {course.syllabus.length} modules · {lectureCount(course)} classes ·{" "}
        {Math.round(totalMinutes(course) / 60)} hours live
      </p>
      <Accordion
        defaultOpen={0}
        items={course.syllabus.map((m, i) => ({
          q: `${String(i + 1).padStart(2, "0")}  ${m.title}`,
          a: (
            <ul className="divide-y divide-line">
              {m.lectures.map((l) => (
                <li
                  key={l.title}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <span className="flex items-center gap-2.5">
                    <VideoIcon width={16} height={16} className="text-muted" />{" "}
                    {l.title}
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-muted">
                    {l.mins} min
                  </span>
                </li>
              ))}
            </ul>
          ),
        }))}
      />
    </div>
  );
}

function Batches({
  course,
  onPick,
}: {
  course: Course;
  onPick: (id: string) => void;
}) {
  const allFull = course.batches.every((b) => b.seatsLeft === 0);
  return (
    <div className="space-y-3">
      {course.batches.map((b, i) => (
        <motion.article
          key={b.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.08 }}
          className={`flex flex-col gap-4 rounded-[28px] border-[1.5px] p-5 sm:flex-row sm:items-center ${b.seatsLeft ? "border-white bg-white/80" : "border-dashed border-ink/15 bg-white/40"}`}
        >
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              Batch {i + 1}
            </p>
            <p className="mt-1 text-lg font-extrabold">
              Starts {shortDate(b.start)} · {istTime(b.time)} IST
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
              <DayPills days={b.days} /> {b.weeks} weeks
            </div>
          </div>
          <div className="sm:w-56">
            <SeatsBar left={b.seatsLeft} total={b.seatsTotal} />
          </div>
          <Button
            variant={b.seatsLeft ? "dark" : "ghost"}
            disabled={!b.seatsLeft}
            onClick={() => onPick(b.id)}
          >
            {b.seatsLeft ? "Pick this batch" : "Full"}
          </Button>
        </motion.article>
      ))}
      {allFull && <Waitlist />}
      <p className="pt-2 text-xs text-muted">
        Times are in IST (India Standard Time). Seat counts update live.
      </p>
    </div>
  );
}

function Waitlist() {
  const toast = useToast();
  const [done, setDone] = useState(false);
  return done ? (
    <p className="rounded-[22px] bg-mint/40 p-4 font-semibold">
      You are on the waitlist. We will email you the moment a seat opens.
    </p>
  ) : (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setDone(true);
        toast({ tone: "success", text: "Added to the waitlist" });
      }}
      className="flex flex-col gap-3 rounded-[28px] border-[1.5px] border-dashed border-brand-deep/40 bg-brand-soft p-5 sm:flex-row sm:items-end"
    >
      <Field
        label="Every batch is full. Get told first when a seat opens."
        type="email"
        required
        placeholder="you@college.edu"
        className="flex-1"
      />
      <Button type="submit">Join waitlist</Button>
    </form>
  );
}

function Reviews({ course }: { course: Course }) {
  const counts = [5, 4, 3, 2, 1].map(
    (s) => course.reviews.filter((r) => r.rating === s).length,
  );
  const total = course.reviews.length || 1;
  return (
    <div className="grid gap-5 md:grid-cols-[220px_1fr]">
      <div className="rounded-[28px] bg-ink p-6 text-white">
        <p className="text-6xl font-extrabold tracking-tight">
          {course.rating}
        </p>
        <div className="mt-1">
          <Stars value={course.rating} size={16} />
        </div>
        <p className="mt-1 text-sm text-white/60">
          {course.reviewCount} ratings
        </p>
        <ul className="mt-5 space-y-1.5">
          {counts.map((n, i) => (
            <li key={i} className="flex items-center gap-2 text-xs">
              <span className="w-3">{5 - i}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-pill bg-white/10">
                <motion.span
                  className="block h-full rounded-pill bg-butter"
                  initial={{ width: 0 }}
                  animate={{ width: `${(n / total) * 100}%` }}
                  transition={{
                    type: "spring",
                    stiffness: 60,
                    damping: 14,
                    delay: 0.1 * i,
                  }}
                />
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-white/45">
          Bars show the recent reviews below.
        </p>
      </div>
      <ul className="space-y-3">
        {course.reviews.map((r) => (
          <li
            key={r.name}
            className="rounded-[28px] border-[1.5px] border-white bg-white/80 p-5"
          >
            <div className="flex items-center gap-3">
              <Avatar seed={r.seed} size={40} ring={false} />
              <div className="flex-1">
                <p className="font-extrabold">{r.name}</p>
                <p className="text-xs text-muted">{r.college}</p>
              </div>
              <Stars value={r.rating} />
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-ink/80">
              {r.text}
            </p>
            {r.reply && (
              <div className="mt-3 rounded-2xl border-l-4 border-brand bg-brand-soft/60 p-3 text-sm">
                <p className="font-bold">
                  Reply from {getTutor(course.tutor)?.name}
                </p>
                <p className="mt-0.5 text-ink/75">{r.reply}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────── price box ───────── */
function PriceBox({
  course,
  allFull,
  onEnroll,
}: {
  course: Course;
  allFull: boolean;
  onEnroll: () => void;
}) {
  const toast = useToast();
  const [saved, setSaved] = useState(false);
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<{ ok: boolean; msg: string } | null>(
    null,
  );
  const off = Math.round((1 - course.pricePaise / course.mrpPaise) * 100);

  const [sharing, setSharing] = useState(false);
  const wish = () => {
    setSaved(!saved);
    toast({
      tone: "info",
      text: saved ? "Removed from wishlist" : "Saved to wishlist",
      action: { label: "Undo", run: () => setSaved(saved) },
    });
  };

  return (
    <div className="sticky top-28 rounded-[32px] border-[1.5px] border-white bg-white/90 p-6 shadow-[0_30px_60px_-36px_rgb(43_45_51/0.55)] backdrop-blur">
      <div className="flex items-end gap-2">
        <span className="text-4xl font-extrabold tracking-tight">
          {rupees(course.pricePaise)}
        </span>
        <span className="pb-1 text-muted line-through">
          {rupees(course.mrpPaise)}
        </span>
        {off > 0 && (
          <span className="mb-1.5 ml-auto rounded-pill bg-mint/60 px-2 py-0.5 text-xs font-bold">
            {off}% off
          </span>
        )}
      </div>
      <p className="mt-1 text-xs text-muted">
        Includes 18% GST. No-cost EMI available.
      </p>

      <form
        className="mt-5 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          if (!c) return;
          setCoupon(
            c === "PLACED10"
              ? {
                  ok: true,
                  msg: "PLACED10 works: 10% off, applied at checkout",
                }
              : { ok: false, msg: "That code is not valid for this course" },
          );
        }}
      >
        <label htmlFor="coupon" className="sr-only">
          Coupon code
        </label>
        <input
          id="coupon"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Coupon code"
          className="h-11 min-w-0 flex-1 rounded-pill border-[1.5px] border-line bg-white px-4 text-sm font-semibold uppercase outline-none placeholder:normal-case focus:border-brand"
        />
        <button
          type="submit"
          className="min-h-11 rounded-pill bg-ink/5 px-4 text-sm font-bold hover:bg-ink/10"
        >
          Apply
        </button>
      </form>
      <AnimatePresence>
        {coupon && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            role="status"
            className={`mt-2 text-xs font-semibold ${coupon.ok ? "text-success" : "text-danger"}`}
          >
            {coupon.msg}
          </motion.p>
        )}
      </AnimatePresence>

      <Button size="lg" className="mt-5 w-full" arrow onClick={onEnroll}>
        {allFull ? "Join waitlist" : "Enroll now"}
      </Button>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <IconAction label="Share" onClick={() => setSharing(true)}>
          <ShareIcon width={18} height={18} />
        </IconAction>
        <IconAction
          label={saved ? "Saved" : "Wishlist"}
          onClick={wish}
          active={saved}
        >
          <motion.span animate={{ scale: saved ? [1, 1.4, 1] : 1 }}>
            <HeartIcon
              width={18}
              height={18}
              fill={saved ? "currentColor" : "none"}
            />
          </motion.span>
        </IconAction>
        <a
          href={CONTACT.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl bg-app text-xs font-bold hover:bg-brand-soft"
        >
          <ChatIcon width={18} height={18} /> Ask
        </a>
      </div>
      <ShareSheet
        open={sharing}
        onClose={() => setSharing(false)}
        path={`/courses/${course.slug}`}
        text={`Thinking of joining ${course.title}. Live classes for placements:`}
        card={{
          eyebrow: "Live course",
          title: course.title,
          sub: rupees(course.pricePaise),
          tone: "dark",
        }}
      />
      <HandNote arrow="none" className="mt-5 text-center">
        7-day refund, no awkward calls
      </HandNote>
    </div>
  );
}

function IconAction({
  label,
  onClick,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-bold transition-colors ${active ? "bg-blush/50 text-danger" : "bg-app hover:bg-brand-soft"}`}
    >
      {children}
      {label}
    </button>
  );
}

/* ───────── P-04 batch picker ───────── */
function BatchPicker({
  course,
  open,
  initial,
  onClose,
}: {
  course: Course;
  open: boolean;
  initial: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const firstOpen = course.batches.find((b) => b.seatsLeft > 0)?.id ?? "";
  const [choice, setChoice] = useState<string | null>(null);
  const value = choice ?? (initial || firstOpen);
  const allFull = !firstOpen;

  const close = () => {
    setChoice(null);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title={allFull ? "Every batch is full" : "Pick your batch"}
    >
      {allFull ? (
        <Waitlist />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            // login first; checkout re-checks the seat and price on the server
            router.push(
              `/login?next=${encodeURIComponent(`/checkout/${value}`)}`,
            );
          }}
        >
          <fieldset>
            <legend className="sr-only">Batches for {course.title}</legend>
            <div className="space-y-2.5">
              {course.batches.map((b) => (
                <BatchOption
                  key={b.id}
                  b={b}
                  checked={value === b.id}
                  onChange={() => setChoice(b.id)}
                />
              ))}
            </div>
          </fieldset>
          <p className="mt-4 text-xs text-muted">
            Times in IST. Your seat is held for 10 minutes at checkout.
          </p>
          <Button type="submit" size="lg" className="mt-4 w-full" arrow>
            Continue
          </Button>
        </form>
      )}
    </Dialog>
  );
}

function BatchOption({
  b,
  checked,
  onChange,
}: {
  b: Batch;
  checked: boolean;
  onChange: () => void;
}) {
  const full = b.seatsLeft === 0;
  return (
    <label
      className={`relative flex cursor-pointer items-center gap-4 rounded-[22px] border-[1.5px] p-4 transition-colors ${
        full
          ? "cursor-not-allowed border-dashed border-ink/15 opacity-60"
          : checked
            ? "border-ink bg-white"
            : "border-line bg-white/70 hover:border-ink/40"
      }`}
    >
      <input
        type="radio"
        name="batch"
        value={b.id}
        checked={checked}
        onChange={onChange}
        disabled={full}
        className="peer sr-only"
      />
      <span
        className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 peer-focus-visible:shadow-[0_0_0_4px_var(--color-brand-soft)] ${checked ? "border-ink" : "border-line"}`}
      >
        {checked && (
          <motion.span
            layoutId="batch-dot"
            className="h-3 w-3 rounded-full bg-brand"
          />
        )}
      </span>
      <span className="flex-1">
        <span className="block font-extrabold">
          {shortDate(b.start)} · {istTime(b.time)}
        </span>
        <span className="mt-1 flex items-center gap-2">
          <DayPills days={b.days} />
        </span>
      </span>
      <span
        className={`text-right text-xs font-bold ${full ? "text-muted" : b.seatsLeft <= 10 ? "text-danger" : "text-muted"}`}
      >
        {full ? "Full" : `${b.seatsLeft} seats left`}
      </span>
    </label>
  );
}
