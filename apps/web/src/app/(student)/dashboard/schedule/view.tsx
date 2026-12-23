"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { CalendarIcon, ChecklistIcon, ClockIcon, FileIcon, PlayIcon } from "@/components/icons";
import { Sparkle } from "@/components/illustrations";
import { download } from "@/lib/checkout";
import { Segmented, LiveBadge } from "@/components/ui";
import { Chip, PageHead } from "@/components/student/kit";
import { ongoingCourses } from "@/lib/data";
import { assignments, at, courseById, DAY_MS, fmtTime, JOIN_EARLY_MS, sessions, shortCourse, tests, type Session } from "@/lib/student";
import { useNow } from "@/lib/use-now";

type Kind = "class" | "test" | "due";
type Item = { key: string; kind: Kind; day: number; start: number; end?: number; title: string; courseId: string; href: string; live?: boolean; session?: Session };

const KIND = {
  class: { label: "Class", cls: "bg-ink text-white", dot: "bg-ink", Icon: PlayIcon },
  test: { label: "Test", cls: "bg-violet text-white", dot: "bg-violet", Icon: ChecklistIcon },
  due: { label: "Due", cls: "bg-brand text-ink", dot: "bg-brand", Icon: FileIcon },
} as const;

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

const DAYF = new Intl.DateTimeFormat("en-IN", { weekday: "short" });
const NUMF = new Intl.DateTimeFormat("en-IN", { day: "numeric" });
const LONGF = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" });
const MONTHF = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" });

export function ScheduleView() {
  const now = useNow(30_000);
  const [sel, setSel] = useState(0);
  const [dir, setDir] = useState(1);
  const [view, setView] = useState<"Week" | "Month">("Week");
  const [course, setCourse] = useState("all");
  const tz = useMemo(() => (now ? Intl.DateTimeFormat().resolvedOptions().timeZone.replace("Calcutta", "Kolkata") : ""), [now]);

  const all = useMemo(() => (now ? itemsFor(now, -35, 41) : []), [now]);
  const filtered = all.filter((i) => course === "all" || i.courseId === course);
  const dayItems = (d: number) => filtered.filter((i) => i.day === d);
  const pick = (d: number) => {
    setDir(d > sel ? 1 : -1);
    setSel(d);
  };

  return (
    <>
      <PageHead
        title="Schedule"
        note={now ? LONGF.format(at(now, sel)) : " "}
        action={
          <div className="hidden w-56 lg:block">
            <Segmented options={["Week", "Month"] as const} value={view} onChange={setView} label="Calendar view" />
          </div>
        }
      />

      {/* filters + legend */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {[{ id: "all" }, ...ongoingCourses].map((c) => (
            <button
              key={c.id}
              onClick={() => setCourse(c.id)}
              aria-pressed={course === c.id}
              className={`min-h-11 shrink-0 rounded-pill border-[1.5px] px-4 text-sm font-semibold transition-colors ${course === c.id ? "border-ink bg-ink text-white" : "border-line bg-white/70 hover:border-ink/30"}`}
            >
              {c.id === "all" ? "All courses" : shortCourse(c.id)}
            </button>
          ))}
        </div>
        <ul className="flex shrink-0 gap-3 text-xs font-semibold text-muted" aria-label="Legend">
          {(Object.keys(KIND) as Kind[]).map((k) => (
            <li key={k} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${KIND[k].dot}`} /> {KIND[k].label === "Due" ? "Due date" : KIND[k].label}
            </li>
          ))}
        </ul>
      </div>

      {!now ? (
        <div className="mt-6 space-y-4">
          <div className="skeleton h-24 rounded-card" />
          <div className="skeleton h-36 rounded-card" />
        </div>
      ) : view === "Month" ? (
        <MonthView now={now} items={filtered} sel={sel} onPick={pick} />
      ) : (
        <>
          {/* week strip (mobile + tablet) / week grid (desktop) */}
          <div role="tablist" aria-label="Pick a day" className="no-scrollbar -mx-4 mt-5 flex gap-2.5 overflow-x-auto px-4 pb-3 pt-2 sm:mx-0 sm:grid sm:grid-cols-7 sm:px-0">
            {Array.from({ length: 7 }, (_, d) => {
              const on = d === sel;
              const kinds = [...new Set(dayItems(d).map((i) => i.kind))];
              return (
                <motion.button
                  key={d}
                  role="tab"
                  aria-selected={on}
                  onClick={() => pick(d)}
                  initial={{ opacity: 0, y: 20, scale: 0.8 }}
                  animate={{ opacity: 1, y: on ? -4 : 0, scale: 1 }}
                  whileHover={{ y: -6 }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: "spring", stiffness: 380, damping: 22, delay: d * 0.04 }}
                  className={`relative flex min-w-[64px] flex-1 flex-col items-center gap-1 rounded-pill border-[1.5px] py-4 transition-colors ${on ? "border-ink text-white" : "border-line bg-white/80"}`}
                >
                  {on && <motion.span layoutId="day-active" className="absolute -inset-[1.5px] rounded-pill bg-ink shadow-lift" transition={{ type: "spring", stiffness: 420, damping: 30 }} />}
                  <span className={`relative text-xs font-semibold ${on ? "text-white/70" : "text-muted"}`}>{d === 0 ? "Today" : DAYF.format(at(now, d))}</span>
                  <span className="relative text-xl font-extrabold">{NUMF.format(at(now, d))}</span>
                  <span className="relative flex h-1.5 gap-1">
                    {kinds.map((k) => (
                      <span key={k} className={`h-1.5 w-1.5 rounded-full ${k === "class" && on ? "bg-white" : KIND[k].dot}`} />
                    ))}
                  </span>
                </motion.button>
              );
            })}
          </div>
          <DayList now={now} items={dayItems(sel)} dir={dir} sel={sel} />
        </>
      )}

      <p className="mt-6 text-center text-xs text-muted">
        Times shown in your time zone{tz ? ` (${tz})` : ""}. Classes are scheduled in IST.
      </p>
    </>
  );
}

function DayList({ now, items, dir, sel }: { now: number; items: Item[]; dir: number; sel: number }) {
  return (
    <section aria-label="This day" className="mt-4 overflow-hidden px-1 pb-4">
      <AnimatePresence mode="popLayout" custom={dir} initial={false}>
        {items.length ? (
          <motion.ol
            key={sel}
            custom={dir}
            initial={{ x: dir * 60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: dir * -60, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="grid gap-3 lg:grid-cols-2"
          >
            {items.map((it, i) => (
              <motion.li key={it.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.06 }}>
                <ItemCard it={it} now={now} />
              </motion.li>
            ))}
          </motion.ol>
        ) : (
          <motion.div
            key={`empty-${sel}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center rounded-card border-[1.5px] border-dashed border-line bg-white/70 px-6 py-12 text-center"
          >
            <motion.span animate={{ rotate: 360 }} transition={{ duration: 8, repeat: Infinity, ease: "linear" }}>
              <Sparkle className="w-12" />
            </motion.span>
            <p className="mt-3 text-lg font-extrabold">Enjoy your free day</p>
            <p className="mt-1 max-w-[30ch] text-sm text-muted">Nothing scheduled. Maybe rewatch a recording or try a practice test?</p>
            <Link href="/dashboard/recordings" className="mt-4 inline-flex min-h-11 items-center rounded-pill bg-brand px-5 text-sm font-bold text-ink">
              Open recordings
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function ItemCard({ it, now }: { it: Item; now: number }) {
  const k = KIND[it.kind];
  const course = courseById(it.courseId);
  const canJoin = it.kind === "class" && (it.live || (now >= it.start - JOIN_EARLY_MS && now <= (it.end ?? it.start)));
  const past = (it.end ?? it.start) < now && !it.live;
  return (
    <div className={`relative flex items-center gap-3 rounded-card border-[1.5px] p-3 pr-4 transition-shadow hover:shadow-soft sm:gap-4 sm:p-4 ${it.live ? "glow-border border-live/40 bg-white" : "border-white bg-white/80"} ${past ? "opacity-60" : ""}`}>
      <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${k.cls}`}>
        <k.Icon width={20} height={20} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {it.live ? <LiveBadge /> : <Chip tone={it.kind === "class" ? "ink" : it.kind === "test" ? "violet" : "brand"}>{k.label}</Chip>}
          <span className="inline-flex items-center gap-1 text-xs font-bold text-muted">
            <ClockIcon width={13} height={13} /> {fmtTime(it.start)}
            {it.session && ` · ${it.session.durationMin} min`}
          </span>
        </div>
        <Link href={it.href} className="mt-1 block font-extrabold leading-snug after:absolute after:inset-0 after:rounded-card">
          {it.title}
        </Link>
        <p className="text-xs text-muted">
          {shortCourse(it.courseId)}
          {course && ` · ${course.tutor}`}
        </p>
      </div>
      <div className="relative z-10 flex shrink-0 flex-col items-end gap-1.5">
        {canJoin ? (
          <Link href={it.href} className="inline-flex min-h-11 items-center rounded-pill bg-live px-4 text-sm font-extrabold text-white shadow-[0_8px_20px_-8px_var(--color-live)]">
            Join
          </Link>
        ) : (
          !past && (
            <button onClick={() => download(`${it.key}.ics`, ics(it), "text/calendar")} aria-label={`Add ${it.title} to calendar`} title="Add to calendar" className="grid h-11 w-11 place-items-center rounded-full bg-ink/5 hover:bg-ink hover:text-white">
              <CalendarIcon width={18} height={18} />
            </button>
          )
        )}
      </div>
    </div>
  );
}

function MonthView({ now, items, sel, onPick }: { now: number; items: Item[]; sel: number; onPick: (d: number) => void }) {
  const [offset, setOffset] = useState(0);
  const base = new Date(now);
  const first = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const startPad = (first.getDay() + 6) % 7; // Monday first
  const daysIn = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const today0 = at(now, 0);
  const dayOff = (date: Date) => Math.round((date.getTime() - today0) / DAY_MS);
  const selItems = items.filter((i) => i.day === sel);

  return (
    <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="rounded-card border-[1.5px] border-white bg-white/75 p-4 backdrop-blur sm:p-5" aria-label="Month calendar">
        <div className="mb-3 flex items-center justify-between">
          <button onClick={() => setOffset(offset - 1)} disabled={offset <= -1} className="min-h-11 rounded-pill px-4 font-bold hover:bg-white disabled:opacity-30">
            ‹ Prev
          </button>
          <p className="text-lg font-extrabold">{MONTHF.format(first)}</p>
          <button onClick={() => setOffset(offset + 1)} disabled={offset >= 1} className="min-h-11 rounded-pill px-4 font-bold hover:bg-white disabled:opacity-30">
            Next ›
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-muted">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <span key={d} className="py-1">
              {d}
            </span>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={offset} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: startPad }, (_, i) => (
              <span key={`p${i}`} />
            ))}
            {Array.from({ length: daysIn }, (_, i) => {
              const date = new Date(first.getFullYear(), first.getMonth(), i + 1);
              const d = dayOff(date);
              const its = items.filter((x) => x.day === d);
              const on = d === sel;
              return (
                <button
                  key={i}
                  onClick={() => onPick(d)}
                  aria-pressed={on}
                  aria-label={`${LONGF.format(date)}: ${its.length} items`}
                  className={`relative flex min-h-20 flex-col items-start rounded-2xl p-1.5 text-left transition-colors ${on ? "bg-ink text-white" : d === 0 ? "bg-brand-soft" : "bg-white hover:bg-app"}`}
                >
                  <span className="text-xs font-extrabold">{i + 1}</span>
                  <span className="mt-auto w-full space-y-0.5">
                    {its.slice(0, 2).map((x) => (
                      <span key={x.key} className={`block truncate rounded-md px-1 text-[10px] font-bold ${KIND[x.kind].cls}`}>
                        {x.title}
                      </span>
                    ))}
                    {its.length > 2 && <span className="block text-[10px] font-bold opacity-70">+{its.length - 2} more</span>}
                  </span>
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </section>
      <section aria-label="Selected day">
        <p className="mb-3 font-extrabold">{LONGF.format(at(now, sel))}</p>
        {selItems.length ? (
          <ul className="space-y-3">
            {selItems.map((it) => (
              <li key={it.key}>
                <ItemCard it={it} now={now} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-card border-[1.5px] border-dashed border-line bg-white/60 p-6 text-center text-sm text-muted">Enjoy your free day.</p>
        )}
      </section>
    </div>
  );
}
