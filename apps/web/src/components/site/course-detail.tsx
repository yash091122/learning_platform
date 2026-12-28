"use client";

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { getTutor, HOME_FAQ, lectureCount, totalMinutes, type Batch, type Course } from "@/lib/catalog";
import { CONTACT, istTime, rupees, shortDate } from "@/lib/site";
import {
  BookIcon,
  CalendarIcon,
  ChatIcon,
  CheckIcon,
  ChecklistIcon,
  ChevronRight,
  HeartIcon,
  PlayIcon,
  ShareIcon,
  StarIcon,
  StarOutlineIcon,
  UsersIcon,
} from "../icons";
import { Avatar } from "../ui";
import { Button, DayPills, Dialog, Field, SeatsBar, Stars, useToast } from "../kit";
import { ParallaxStage } from "../motion";
import { Heads, ITEM, LIST, Rows, SPRING, Stage, StageRed, StageSteps, StageTitle, StageView, type StageTab } from "../stage";
import { DemoModal } from "./landing";
import { ShareSheet } from "../share";
import { Glass } from "../glass";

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

/* Each view has its own heading, drawing and tilt; `null` is the course's own drawing. */
const TABS = [
  { id: "overview", label: "Overview", title: "Inside the course", Icon: BookIcon, art: null, tilt: -10 },
  { id: "syllabus", label: "Syllabus", title: "Your course plan", Icon: ChecklistIcon, art: "book", tilt: 9 },
  { id: "batches", label: "Batches", title: "Pick your days", Icon: CalendarIcon, art: "calendar", tilt: -7 },
  { id: "reviews", label: "Reviews", title: "What students say", Icon: StarOutlineIcon, art: "star", tilt: 12 },
  { id: "faq", label: "FAQ", title: "Good to know", Icon: ChatIcon, art: "question", tilt: -12 },
] as const satisfies readonly StageTab[];
type Tab = (typeof TABS)[number]["id"];

export function CourseDetail({ course }: { course: Course }) {
  const tutor = getTutor(course.tutor)!;
  const urlTab = useUrlTab() as Tab | null;
  const [picked, setPicked] = useState<Tab | null>(null);
  const tab: Tab =
    picked ??
    (urlTab && TABS.some((t) => t.id === urlTab) ? urlTab : "overview");
  const view = TABS.find((t) => t.id === tab)!;
  const [picker, setPicker] = useState<string | null>(null); // preselected batch id, "" = none
  const [demo, setDemo] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [saved, setSaved] = useState(false);
  const toast = useToast();
  const allFull = course.batches.every((b) => b.seatsLeft === 0);
  const off = Math.round((1 - course.pricePaise / course.mrpPaise) * 100);

  const selectTab = (t: Tab) => {
    setPicked(t);
    history.replaceState(null, "", `?tab=${t}`);
  };
  const wish = () => {
    setSaved(!saved);
    toast({
      tone: "info",
      text: saved ? "Removed from wishlist" : "Saved to wishlist",
      action: { label: "Undo", run: () => setSaved(saved) },
    });
  };
  const actions = (
    <>
      <Tool label={saved ? "Saved to wishlist" : "Add to wishlist"} pressed={saved} onClick={wish}>
        <motion.span animate={{ scale: saved ? [1, 1.4, 1] : 1 }} className={saved ? "text-brand" : ""}>
          <HeartIcon width={20} height={20} fill={saved ? "currentColor" : "none"} />
        </motion.span>
      </Tool>
      <Tool label="Share this course" onClick={() => setSharing(true)}>
        <ShareIcon width={20} height={20} />
      </Tool>
    </>
  );

  return (
    /* open on the page, from the very top: the red comes in from the corner of the screen, behind the header */
    <Stage category={course.category} className="-mt-24 sm:-mt-28">
      <ParallaxStage className="relative">
        <div className="grid overflow-clip lg:grid-cols-[43%_1fr] xl:grid-cols-[max(43%,calc(var(--left)+29rem))_1fr]">
          {/* the red shape and what floats round it */}
          <div className="relative flex flex-col lg:sticky lg:top-0 lg:h-[clamp(700px,100dvh,920px)]">
            <StageRed index={TABS.indexOf(view)} view={view} cover={course.slug} wide="lg">
                <nav aria-label="Breadcrumb" className="mb-4 text-sm font-semibold">
                  <Link href="/courses" className="hover:underline">
                    Courses
                  </Link>
                  <span className="mx-2">/</span>
                  <Link href={`/courses?category=${encodeURIComponent(course.category)}`} className="hover:underline">
                    {course.category}
                  </Link>
                </nav>
                <motion.ul initial="hide" animate="show" variants={LIST} className="flex flex-wrap gap-2 text-xs font-bold">
                  {[course.category, course.level, course.language].map((t) => (
                    <motion.li key={t} variants={ITEM} className="rounded-pill bg-white px-3 py-1 text-ink">
                      {t}
                    </motion.li>
                  ))}
                </motion.ul>
                <StageTitle text={course.title} />
                <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.45 }}>
                  <p className="mt-4 max-w-[15rem] text-[17px] font-medium leading-snug">{course.short}</p>
                  <p className="mt-4 flex flex-col gap-1.5 text-sm font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <StarIcon width={16} height={16} />
                      {course.rating} ({course.reviewCount} reviews)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <UsersIcon width={16} height={16} /> {course.students.toLocaleString("en-IN")} students
                    </span>
                  </p>
                  <button
                    onClick={() => setDemo(true)}
                    aria-label="Watch a demo class"
                    className="mt-5 inline-flex min-h-12 items-center gap-3 rounded-pill bg-white py-1.5 pl-1.5 pr-5 font-bold text-ink"
                  >
                    <Liquid clear />
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-press text-white">
                      <PlayIcon width={14} height={14} />
                    </span>
                    Demo class
                  </button>
                </motion.div>
            </StageRed>
            <StageSteps tabs={TABS} value={tab} onSelect={selectTab} className="flex items-center justify-between sm:justify-start sm:gap-3 lg:gap-1.5 lg:pb-8 xl:gap-3" />
          </div>

          {/* the view */}
          <div className="stage-view min-w-0 pb-32 pt-4 lg:pb-36 lg:pt-[clamp(7.5rem,15dvh,9.5rem)]">
            <StageView
              view={view}
              aside={
                <Link
                  href={`/tutors/${tutor.slug}`}
                  aria-label={`Your tutor, ${tutor.name}`}
                  className="group shrink-0 rounded-full transition-transform duration-300 hover:-rotate-6 hover:scale-110"
                >
                  <Avatar seed={tutor.avatarSeed} size={56} ring={false} />
                </Link>
              }
            >
              {tab === "overview" && <Overview course={course} />}
              {tab === "syllabus" && <Syllabus course={course} />}
              {tab === "batches" && <Batches course={course} onPick={(id) => setPicker(id)} />}
              {tab === "reviews" && <Reviews course={course} />}
              {tab === "faq" && <Faq />}
            </StageView>
          </div>
        </div>

        {/* the dock: floats at the foot of the screen until the stage ends */}
        <div className="pointer-events-none sticky bottom-3 z-20 -mt-24 flex justify-center px-3 pb-4 sm:bottom-5 lg:justify-end lg:pr-[max(5rem,var(--left))]">
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ ...SPRING, delay: 0.5 }}
            className="wob dock pointer-events-auto relative flex w-full max-w-[26rem] items-center gap-1 rounded-pill p-2 pl-6 sm:w-auto sm:max-w-none sm:pl-3"
          >
            <Glass tone="liquid" most={40} />
            <div className="hidden items-center sm:flex">
              {actions}
              <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Ask us on WhatsApp" title="Ask us on WhatsApp" className={TOOL}>
                <ChatIcon width={20} height={20} />
              </a>
              <span aria-hidden className="mx-3 h-9 w-px bg-line" />
            </div>
            <p className="mr-auto pr-4 leading-tight">
              <span className="block text-xl font-bold tracking-tight">{rupees(course.pricePaise)}</span>
              <span className="whitespace-nowrap text-xs font-semibold text-muted">
                <s className="font-medium">{rupees(course.mrpPaise)}</s>
                {off > 0 && ` ${off}% off`}
              </span>
            </p>
            <Button size="lg" arrow onClick={() => setPicker("")}>
              {allFull ? "Join waitlist" : "Enroll now"}
            </Button>
          </motion.div>
        </div>
      </ParallaxStage>

      <div className="mt-4 flex justify-center gap-2 sm:hidden">{actions}</div>
      <p className="mt-4 px-4 text-center text-sm text-muted">
        Price includes 18% GST. No-cost EMI available. 7-day refund, no awkward calls.
      </p>

      <ShareSheet
        open={sharing}
        onClose={() => setSharing(false)}
        path={`/courses/${course.slug}`}
        text={`Thinking of joining ${course.title}. Live classes for placements:`}
        card={{ eyebrow: "Live course", title: course.title, sub: rupees(course.pricePaise), tone: "dark" }}
      />
      <BatchPicker course={course} open={picker !== null} initial={picker ?? ""} onClose={() => setPicker(null)} />
      <DemoModal open={demo} onClose={() => setDemo(false)} />
    </Stage>
  );
}

const TOOL = "grid h-12 w-12 shrink-0 place-items-center rounded-full transition-colors hover:bg-brand-soft";
function Tool({ label, pressed, onClick, children }: { label: string; pressed?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} aria-pressed={pressed} className={TOOL}>
      {children}
    </button>
  );
}

/* ───────── views ───────── */
function Ticks({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((x) => (
        <li key={x} className="flex items-start gap-3">
          <CheckIcon width={16} height={16} strokeWidth={3} className="mt-1 shrink-0 text-brand-deep" />
          {x}
        </li>
      ))}
    </ul>
  );
}

function Overview({ course }: { course: Course }) {
  const tutor = getTutor(course.tutor)!;
  const facts = [
    [`${lectureCount(course)} live classes`, `${Math.round(totalMinutes(course) / 60)} hours`],
    [`${course.batches[0]?.weeks ?? 8} weeks`, "fixed weekly days"],
    ["Recordings", "12 months access"],
    [course.language, "teaching language"],
  ];
  return (
    <>
      <motion.ul variants={ITEM} className="stage-pad grid grid-cols-2 gap-x-6 gap-y-4  pb-6">
        {facts.map(([k, v]) => (
          <li key={k} className="leading-tight">
            <p className="font-bold">{k}</p>
            <p className="mt-0.5 text-sm text-muted">{v}</p>
          </li>
        ))}
      </motion.ul>
      <Rows
        first={0}
        items={[
          { title: "What you will learn", body: <Ticks items={course.learn} /> },
          { title: "By the end", body: <Ticks items={course.outcomes} /> },
          { title: "Who it is for", body: <Ticks items={course.forWho} /> },
          { title: "Before you start", body: <Ticks items={course.prereqs} /> },
        ]}
      />
      <motion.div variants={ITEM} className="stage-pad stage-row">
        <Link href={`/tutors/${tutor.slug}`} className="group flex min-h-[76px] items-center gap-4 py-3">
          <Avatar seed={tutor.avatarSeed} size={48} ring={false} />
          <span className="min-w-0 flex-1 leading-snug">
            <span className="block text-[17px] font-semibold">{tutor.name}</span>
            <span className="block text-sm text-muted">Your tutor · {tutor.background.join(" · ")}</span>
          </span>
          <ChevronRight width={20} height={20} className="shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      </motion.div>
    </>
  );
}

const MODULE_ART = ["key", "gear", "pencil", "rocket", "trophy", "star", "chart", "flask"];
function Syllabus({ course }: { course: Course }) {
  return (
    <>
      <Heads left={`${course.syllabus.length} modules`} right={`${Math.round(totalMinutes(course) / 60)} hours live`} />
      <Rows
        items={course.syllabus.map((m, i) => ({
          title: m.title,
          meta: `${m.lectures.length} classes`,
          art: MODULE_ART[i % MODULE_ART.length],
          body: (
            <ol className="space-y-2.5">
              {m.lectures.map((l) => (
                <li key={l.title} className="flex justify-between gap-3">
                  {l.title}
                  <span className="shrink-0 text-sm text-muted">{l.mins} min</span>
                </li>
              ))}
            </ol>
          ),
        }))}
      />
    </>
  );
}

function Batches({ course, onPick }: { course: Course; onPick: (id: string) => void }) {
  const allFull = course.batches.every((b) => b.seatsLeft === 0);
  return (
    <>
      <Heads left="Batch" right="Times in IST" />
      {course.batches.map((b, i) => (
        <motion.article key={b.id} variants={ITEM} className="stage-pad stage-row flex flex-col gap-4 py-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold">Starts {shortDate(b.start)}</h3>
              <p className="text-sm text-muted">
                Batch {i + 1} · {istTime(b.time)} · {b.weeks} weeks
              </p>
            </div>
            <Button variant={b.seatsLeft ? "dark" : "ghost"} disabled={!b.seatsLeft} onClick={() => onPick(b.id)} className="min-h-11 !px-5">
              {b.seatsLeft ? "Pick" : "Full"}
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <DayPills days={b.days} />
            <div className="min-w-40 flex-1">
              <SeatsBar left={b.seatsLeft} total={b.seatsTotal} />
            </div>
          </div>
        </motion.article>
      ))}
      {allFull && (
        <motion.div variants={ITEM} className="stage-pad  pt-5">
          <Waitlist />
        </motion.div>
      )}
    </>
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
  const total = course.reviews.length || 1;
  return (
    <>
      <motion.div variants={ITEM} className="stage-pad flex items-center gap-8  pb-7">
        <div className="shrink-0">
          <p className="text-6xl font-bold tracking-tight">{course.rating}</p>
          <Stars value={course.rating} size={16} />
          <p className="text-sm text-muted">{course.reviewCount} ratings</p>
        </div>
        <div className="flex-1">
          <ul className="space-y-1.5" aria-label="Recent reviews by stars">
            {[5, 4, 3, 2, 1].map((s, i) => (
              <li key={s} className="flex items-center gap-2 text-xs font-semibold">
                <span className="w-3">{s}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-pill bg-brand-soft">
                  <motion.span
                    className="block h-full rounded-pill bg-brand"
                    initial={{ width: 0 }}
                    animate={{ width: `${(course.reviews.filter((r) => r.rating === s).length / total) * 100}%` }}
                    transition={{ type: "spring", stiffness: 60, damping: 14, delay: 0.1 * i }}
                  />
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Bars show the recent reviews below.</p>
        </div>
      </motion.div>
      {course.reviews.map((r) => (
        <motion.article key={r.name} variants={ITEM} className="stage-pad stage-row py-5">
          <div className="flex items-center gap-3">
            <Avatar seed={r.seed} size={44} ring={false} />
            <div className="min-w-0 flex-1 leading-snug">
              <h3 className="font-semibold">{r.name}</h3>
              <p className="text-sm text-muted">{r.college}</p>
            </div>
            <Stars value={r.rating} />
          </div>
          <p className="mt-3 text-[15px] leading-relaxed text-ink/80">{r.text}</p>
          {r.reply && (
            <p className="mt-3 border-l-2 border-brand pl-4 text-sm leading-relaxed text-ink/80">
              <span className="block font-bold text-ink">Reply from {getTutor(course.tutor)?.name}</span>
              {r.reply}
            </p>
          )}
        </motion.article>
      ))}
    </>
  );
}

function Faq() {
  return <Rows first={0} items={HOME_FAQ.slice(0, 5).map((f) => ({ title: f.q, body: f.a }))} />;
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
