"use client";

/* The headline is the day that is chosen (the landing's days of the week); under it the week or the month, then that day as open lines. */
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Art } from "@/components/art";
import { RISE, stagger } from "@/components/home-kit";
import { ArrowLeft, ArrowRight, CalendarIcon } from "@/components/icons";
import { ButtonLink } from "@/components/kit";
import { Liquid } from "@/components/liquid-glass";
import { AnimatedTitle } from "@/components/motion";
import { CourseDot, courseHue, Row } from "@/components/student/rows";
import { LiveBadge, Segmented } from "@/components/ui";
import { download } from "@/lib/checkout";
import { ongoingCourses } from "@/lib/data";
import { assignments, at, courseById, DAY_MS, fmtTime, JOIN_EARLY_MS, sessions, shortCourse, tests, type Session } from "@/lib/student";
import { useNow } from "@/lib/use-now";

type Kind = "class" | "test" | "due";
type Item = { key: string; kind: Kind; day: number; start: number; end?: number; title: string; courseId: string; href: string; live?: boolean; session?: Session };

/* Classes repeat weekly; tests and due dates are one-offs */
function itemsFor(now: number, from: number, to: number) {
  const out: Item[] = [];
  for (let d = from; d <= to; d++) {
    const wd = ((d % 7) + 7) % 7;
    for (const s of sessions.filter((x) => x.day === wd)) {
      const start = at(now, d, s.time);
      out.push({ key: `${s.id}-${d}`, kind: "class", day: d, start, end: start + s.durationMin * 60_000, title: s.title, courseId: s.courseId, href: `/dashboard/live/${s.id}`, live: d === 0 && s.live, session: s });
    }
  }
  for (const t of tests) if (t.opensDay >= from && t.opensDay <= to) out.push({ key: t.id, kind: "test", day: t.opensDay, start: at(now, t.opensDay, t.opensAt), title: t.title, courseId: t.courseId, href: `/dashboard/tests/${t.id}` });
  for (const a of assignments) if (a.dueDay >= from && a.dueDay <= to && (a.status === "pending" || a.status === "late")) out.push({ key: a.id, kind: "due", day: a.dueDay, start: at(now, a.dueDay, a.dueTime), title: a.title, courseId: a.courseId, href: `/dashboard/assignments/${a.id}` });
  return out.sort((a, b) => a.start - b.start);
}

const ics = (it: Item) => {
  const s = (t: number) => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//placement//schedule//EN", "BEGIN:VEVENT", `UID:${it.key}@placement`, `DTSTAMP:${s(Date.now())}`, `DTSTART:${s(it.start)}`, `DTEND:${s(it.end ?? it.start + 3600e3)}`, `SUMMARY:${it.title} (${shortCourse(it.courseId)})`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
};

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", o);
const DAYF = fmt({ weekday: "short" });
const WEEKDAYF = fmt({ weekday: "long" });
const NUMF = fmt({ day: "numeric" });
const DATEF = fmt({ day: "numeric", month: "long" });
const LONGF = fmt({ weekday: "long", day: "numeric", month: "long" });
const MONTHF = fmt({ month: "long", year: "numeric" });

const VIEWS = ["Week", "Month"] as const;

export function ScheduleView() {
  const now = useNow(30_000);
  const [sel, setSel] = useState(0);
  const [dir, setDir] = useState(1);
  const [view, setView] = useState<(typeof VIEWS)[number]>("Week");
  const [course, setCourse] = useState("all");
  const tz = useMemo(() => (now ? Intl.DateTimeFormat().resolvedOptions().timeZone.replace("Calcutta", "Kolkata") : ""), [now]);

  const all = useMemo(() => (now ? itemsFor(now, -35, 41) : []), [now]);
  const filtered = all.filter((i) => course === "all" || i.courseId === course);
  const pick = (d: number) => {
    setDir(d > sel ? 1 : -1);
    setSel(d);
  };
  const show = (v: (typeof VIEWS)[number]) => {
    if (v === "Week" && (sel < 0 || sel > 6)) pick(0); // a day the week does not show
    setView(v);
  };
  const near = sel === 0 ? "Today" : sel === 1 ? "Tomorrow" : "";
  const day = near || WEEKDAYF.format(at(now, sel));
  const list = now > 0 && <DayList now={now} items={filtered.filter((i) => i.day === sel)} dir={dir} sel={sel} />;

  return (
    <>
      <h1 className="sr-only">Schedule</h1>
      <header className="pt-2 lg:pt-6">
        <AnimatedTitle key={day} text={day} className="text-[clamp(2.75rem,1.2rem+6vw,6rem)] leading-none" />
        <div className="mt-2 flex min-h-13 items-center justify-between gap-4">
          <p className="text-muted sm:text-lg" aria-live="polite">
            {now > 0 && `${near ? `${DAYF.format(at(now, sel))}, ` : ""}${DATEF.format(at(now, sel))}`}
          </p>
          <div className="w-40 shrink-0 sm:w-52">
            <Segmented options={VIEWS} value={view} onChange={show} label="Calendar view" />
          </div>
        </div>
      </header>

      {!now ? (
        <div className="mt-6 space-y-4">
          <div className="skeleton h-24 rounded-card" />
          <div className="skeleton h-36 rounded-card" />
        </div>
      ) : view === "Week" ? (
        <>
          <Week now={now} items={filtered} sel={sel} onPick={pick} />
          <CourseFilter value={course} onChange={setCourse} />
          {list}
        </>
      ) : (
        <div className="grid grid-cols-1 gap-x-14 xl:grid-cols-2">
          <Month now={now} items={filtered} sel={sel} onPick={pick} />
          <div>
            <CourseFilter value={course} onChange={setCourse} />
            {list}
          </div>
        </div>
      )}

      {/* only worth saying to someone who is elsewhere */}
      {tz && tz !== "Asia/Kolkata" && <p className="mt-6 text-sm text-muted">Times shown in your time zone ({tz}). Classes are scheduled in IST.</p>}
    </>
  );
}

/* Which course; the dots are the ones on the days */
function CourseFilter({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <div role="group" aria-label="Course" className="no-scrollbar -mx-4 mt-5 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
      {["all", ...ongoingCourses.map((c) => c.id)].map((id) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          className={`min-h-11 shrink-0 rounded-pill px-4 text-sm font-semibold transition-colors duration-300 ${value === id ? "bg-white text-ink shadow-soft" : "text-muted hover:text-ink"}`}
        >
          {id === "all" ? "All courses" : <CourseDot id={id} />}
        </button>
      ))}
    </div>
  );
}

/* One dot for each course that has something that day */
function Dots({ items }: { items: Item[] }) {
  return (
    <span aria-hidden className="relative flex h-1.5 justify-center gap-1">
      {[...new Set(items.map((i) => i.courseId))].map((id) => (
        <span key={id} style={courseHue(id)} className="h-1.5 w-1.5 rounded-full bg-(--hue-main)" />
      ))}
    </span>
  );
}

type DaysProps = { now: number; items: Item[]; sel: number; onPick: (d: number) => void };
const dayLabel = (time: number, n: number) => `${LONGF.format(time)}: ${n ? `${n} ${n === 1 ? "item" : "items"}` : "free"}`;

function Week({ now, items, sel, onPick }: DaysProps) {
  return (
    <motion.div role="group" aria-label="Pick a day" variants={stagger(0.1)} initial="hidden" animate="show" className="-mx-2 mt-5 grid grid-cols-7 sm:mx-0 sm:gap-2">
      {Array.from({ length: 7 }, (_, d) => {
        const on = d === sel;
        const its = items.filter((i) => i.day === d);
        return (
          <motion.button
            key={d}
            variants={RISE}
            onClick={() => onPick(d)}
            aria-pressed={on}
            aria-label={dayLabel(at(now, d), its.length)}
            className={`group relative flex flex-col items-center gap-2 rounded-[28px] py-4 transition-colors duration-300 sm:py-6 ${on ? "text-white" : "text-ink"}`}
          >
            {on && <motion.span layoutId="day-on" className="absolute inset-0 rounded-[28px] bg-ink shadow-soft" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
            <span className={`relative text-xs font-semibold sm:text-sm ${on ? "text-white/70" : "text-muted"}`}>{DAYF.format(at(now, d))}</span>
            <span className="relative font-head text-2xl font-extrabold leading-none tracking-tight transition-transform duration-500 ease-spring group-hover:-translate-y-1 sm:text-4xl lg:text-5xl">{NUMF.format(at(now, d))}</span>
            <Dots items={its} />
          </motion.button>
        );
      })}
    </motion.div>
  );
}

function Month({ now, items, sel, onPick }: DaysProps) {
  const [offset, setOffset] = useState(0);
  const base = new Date(now);
  const first = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const startPad = (first.getDay() + 6) % 7; // Monday first
  const daysIn = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const dayOff = (date: Date) => Math.round((date.getTime() - at(now, 0)) / DAY_MS);
  const nav = "grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-white disabled:opacity-30";

  return (
    <section aria-label="Month calendar" className="mt-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl sm:text-2xl">{MONTHF.format(first)}</h2>
        <div className="flex gap-1">
          <button onClick={() => setOffset(offset - 1)} disabled={offset <= -1} aria-label="Previous month" className={nav}>
            <ArrowLeft width={18} height={18} />
          </button>
          <button onClick={() => setOffset(offset + 1)} disabled={offset >= 1} aria-label="Next month" className={nav}>
            <ArrowRight width={18} height={18} />
          </button>
        </div>
      </div>
      <div aria-hidden className="mt-3 grid grid-cols-7 text-center text-xs font-semibold text-muted">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d} className="py-1">
            {d}
          </span>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={offset} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }} className="grid grid-cols-7">
          {Array.from({ length: daysIn }, (_, i) => {
            const date = new Date(first.getFullYear(), first.getMonth(), i + 1);
            const d = dayOff(date);
            const its = items.filter((x) => x.day === d);
            const on = d === sel;
            return (
              <button
                key={i}
                style={i ? undefined : { gridColumnStart: startPad + 1 }}
                onClick={() => onPick(d)}
                aria-pressed={on}
                aria-label={dayLabel(date.getTime(), its.length)}
                className={`relative flex h-14 flex-col items-center justify-center gap-1.5 rounded-[20px] transition-colors duration-300 sm:h-16 ${on ? "text-white" : d === 0 ? "text-brand-deep" : "hover:bg-white"}`}
              >
                {on && <motion.span layoutId="date-on" className="absolute inset-0 rounded-[20px] bg-ink shadow-soft" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                <span className="relative font-semibold leading-none sm:text-lg">{i + 1}</span>
                <Dots items={its} />
              </button>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

function DayList({ now, items, dir, sel }: { now: number; items: Item[]; dir: number; sel: number }) {
  return (
    <section aria-label="This day" className="mt-4 overflow-x-clip">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={sel} initial={{ x: dir * 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: dir * -60, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 28 }}>
          {items.length ? (
            <motion.ol variants={stagger()} initial="hidden" animate="show">
              {items.map((it) => (
                <motion.li key={it.key} variants={RISE}>
                  <ItemRow it={it} now={now} />
                </motion.li>
              ))}
            </motion.ol>
          ) : (
            <div className="flex flex-col items-center gap-1 border-t border-ink/10 py-10 text-center">
              <Art name="rocket" className="animate-float mb-4 w-28" />
              <h2 className="text-2xl sm:text-3xl">Enjoy your free day</h2>
              <p className="mb-5 text-muted">Nothing scheduled. Maybe rewatch a recording?</p>
              <ButtonLink href="/dashboard/recordings">Open recordings</ButtonLink>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

const KIND: Record<Kind, string> = { class: "Class", test: "Test opens", due: "Assignment due" };

function ItemRow({ it, now }: { it: Item; now: number }) {
  const canJoin = it.kind === "class" && (it.live || (now >= it.start - JOIN_EARLY_MS && now <= (it.end ?? it.start)));
  const past = (it.end ?? it.start) < now && !it.live;
  return (
    <Row
      href={it.href}
      courseId={it.courseId}
      quiet={past}
      lead={fmtTime(it.start).replace(":00", "").toUpperCase()}
      title={it.title}
      meta={
        <>
          {it.live && <LiveBadge />}
          <CourseDot id={it.courseId} />
          <span>
            {it.session ? `${it.session.durationMin} min with ${courseById(it.courseId)?.tutor ?? it.session.tutor}` : KIND[it.kind]}
          </span>
        </>
      }
      action={
        canJoin ? (
          <Link href={it.href} className="inline-flex min-h-12 items-center rounded-pill bg-press px-6 font-semibold text-white">
            <Liquid />
            Join
          </Link>
        ) : (
          !past && (
            <button
              onClick={() => download(`${it.key}.ics`, ics(it), "text/calendar")}
              aria-label={`Add ${it.title} to calendar`}
              title="Add to calendar"
              className="inline-grid h-11 w-11 place-items-center rounded-full text-muted transition-colors hover:bg-white hover:text-ink"
            >
              <CalendarIcon width={20} height={20} />
            </button>
          )
        )
      }
    />
  );
}
