"use client";

/* T-01 Tutor home (Today): the next class to teach, what waits for the tutor, the week, the batches. */

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { DAY_MS, fmtDate } from "@/lib/student";
import { adminNotes, batchCourse, canGoLive, getTBatch, isLowEnrollment, ME, monthlyNet, nextSessionOf, payouts, sessionEnd, sessionStart, tutorBatches, tutorSessions, type TSession } from "@/lib/tutor";
import { useNow } from "@/lib/use-now";
import { Column, Columns, Heading, HomeHeader, HomeHero, QuietNote, StartsIn, to12, Todos } from "../home-kit";
import { ArrowRight } from "../icons";
import { ButtonLink } from "../kit";
import { Counter } from "../motion";
import { Chip } from "../student/kit";
import { money, SeatsFill, useDoubts, useToGrade } from "./kit";

const WEEK = 7;
const byTime = (a: TSession, b: TSession) => a.day - b.day || a.time.localeCompare(b.time);
/** When it starts, as it is said: 7 PM */
const hourOf = (s: TSession, now: number) => {
  if (!now) return to12(s.time);
  const t = new Date(sessionStart(s, now));
  return to12(`${t.getHours()}:${t.getMinutes()}`);
};
const planned = tutorSessions.filter((s) => s.status === "scheduled" && s.day >= 0).sort(byTime);

export function TutorToday() {
  const now = useNow(1000);
  const note = adminNotes[0];
  return (
    <>
      <HomeHeader hello={`Hello, ${ME.name.split(" ")[0]}`} />
      <QuietNote store={`tutor-note-${note.id}`}>{note.text}</QuietNote>
      {now ? <NextClass now={now} /> : <div className="min-h-[560px] lg:min-h-[min(56dvh,540px)]" aria-busy="true" aria-label="Loading" />}
      <div className="mt-8 space-y-14 lg:mt-4">
        <NeedsYou />
        <div className="grid grid-cols-1 gap-x-14 gap-y-14 lg:grid-cols-12">
          <Week now={now} />
          <Month />
        </div>
        <Batches now={now} />
      </div>
    </>
  );
}

/* ───────── the next class ───────── */
function NextClass({ now }: { now: number }) {
  const [first, ...rest] = planned.filter((s) => s.day === 0 && sessionEnd(s, now) > now);
  if (!first) return <DayOff now={now} />;

  const batch = getTBatch(first.batchId)!;
  const until = sessionStart(first, now) - now;
  const open = canGoLive(first, now);
  const hour = hourOf(first, now);
  const setup = `/tutor/sessions/${first.id}`;
  return (
    <HomeHero
      eyebrow="Your next class"
      title={first.topic || batchCourse(batch).title}
      // with minutes there is no room for AM or PM, which is said on the left
      word={until <= 0 ? "Now" : hour.includes(":") ? hour.split(" ")[0] : hour}
      art="camera"
      actions={
        <>
          <ButtonLink href={setup} size="lg" arrow className={`min-w-44 ${open ? "!bg-live" : ""}`}>
            {open ? "Go live" : "Set up class"}
          </ButtonLink>
          {until > 0 ? <StartsIn ms={until} /> : <p className="font-semibold">It is time to start</p>}
        </>
      }
    >
      {batch.name}, {batch.seatsFilled} students
      <br />
      Today, {hour} · {first.durationMin} min
      {!first.topic && (
        <Link href={setup} className="mt-1 flex min-h-11 w-fit items-center text-base font-semibold text-danger underline-offset-4 hover:underline">
          Add a topic before you start
        </Link>
      )}
      {rest.map((s) => (
        <Link key={s.id} href={`/tutor/sessions/${s.id}`} className="group flex min-h-11 w-fit items-center gap-2 text-base transition-colors hover:text-ink">
          Then {s.topic || "a class with no topic"}, {hourOf(s, now)}
          <ArrowRight width={16} height={16} className="transition-transform group-hover:translate-x-1" />
        </Link>
      ))}
    </HomeHero>
  );
}

function DayOff({ now }: { now: number }) {
  const next = planned.find((s) => s.day > 0);
  const day = next && now + next.day * DAY_MS;
  return (
    <HomeHero
      eyebrow="Today"
      title="No more classes"
      word={day ? new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(day) : "Free"}
      art="cup"
      actions={
        next ? (
          <ButtonLink href={`/tutor/sessions/${next.id}`} size="lg" arrow>
            Set up next class
          </ButtonLink>
        ) : (
          <ButtonLink href="/tutor/batches/new" size="lg" arrow>
            Create a batch
          </ButtonLink>
        )
      }
    >
      {next && day ? `Your next one is on ${fmtDate(day)} at ${hourOf(next, now)}.` : "Nothing is planned yet."}
    </HomeHero>
  );
}

/* ───────── what waits for the tutor ───────── */
function NeedsYou() {
  const toGrade = useToGrade().length;
  const { unanswered } = useDoubts();
  const missing = planned.filter((s) => s.day < WEEK && (!s.topic || !s.materials)).length;
  const items = [
    { n: toGrade, title: "submissions to grade", href: "/tutor/assignments", art: "pencil" },
    { n: unanswered.length, title: "doubts to answer", href: "/tutor/doubts", art: "question" },
    { n: missing, title: "classes with no topic or files", href: "/tutor/batches/tb1", art: "clipboard" },
    ...tutorBatches.filter(isLowEnrollment).map((b) => ({ n: b.minStudents - b.seatsFilled, title: `more students to fill ${b.name}`, href: `/tutor/batches/${b.id}`, art: "people" })),
  ].filter((i) => i.n > 0);
  return (
    <section aria-labelledby="needs">
      <Heading id="needs">Needs you</Heading>
      <Todos items={items} cols={4} />
    </section>
  );
}

/* ───────── next 7 days ───────── */
function Week({ now }: { now: number }) {
  const [day, setDay] = useState(0);
  const on = (d: number) => planned.filter((s) => s.day === d);
  const fmt = (d: number, o: Intl.DateTimeFormatOptions) => (now ? new Intl.DateTimeFormat("en-IN", o).format(now + d * DAY_MS) : "");
  return (
    <section aria-labelledby="week" className="lg:col-span-8">
      <Heading id="week">Next 7 days</Heading>
      <div role="group" aria-label="Pick a day" className="mt-3 grid grid-cols-7">
        {Array.from({ length: WEEK }, (_, d) => (
          <button key={d} aria-pressed={day === d} onClick={() => setDay(d)} className={`relative flex min-h-20 flex-col items-center justify-center gap-0.5 rounded-3xl transition-colors ${day === d ? "text-white" : "hover:text-brand-deep"}`}>
            {day === d && <motion.span layoutId="week-day" className="absolute inset-0 rounded-3xl bg-ink" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
            <span className={`relative text-xs font-semibold ${day === d ? "text-white/80" : "text-muted"}`}>{d === 0 ? "Today" : fmt(d, { weekday: "short" })}</span>
            <span className="relative text-xl font-semibold">{fmt(d, { day: "numeric" })}</span>
            <span className="relative flex h-1.5 gap-1">
              {on(d).map((s) => (
                <span key={s.id} className="h-1.5 w-1.5 rounded-full bg-brand" />
              ))}
            </span>
            <span className="sr-only">{on(d).length} classes</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.ul key={day} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="mt-3 min-h-36 divide-y divide-ink/10">
          {on(day).map((s) => (
            <li key={s.id}>
              <Link href={`/tutor/sessions/${s.id}`} className="group flex min-h-[72px] items-center gap-4 py-3">
                <span className="w-20 shrink-0 font-semibold">{hourOf(s, now)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{s.topic || "No topic yet"}</span>
                  <span className="block truncate text-sm text-muted">{getTBatch(s.batchId)!.name}</span>
                </span>
                {!s.topic ? <Chip tone="danger">Add topic</Chip> : !s.materials && <Chip tone="butter">Add files</Chip>}
                <ArrowRight width={18} height={18} className="shrink-0 text-muted transition-transform group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
          {!on(day).length && <li className="py-6 text-muted">No classes this day</li>}
        </motion.ul>
      </AnimatePresence>
    </section>
  );
}

/* ───────── this month's money ───────── */
function Month() {
  const month = monthlyNet[monthlyNet.length - 1];
  const prev = monthlyNet[monthlyNet.length - 2];
  const pending = payouts.find((p) => p.status === "pending");
  const max = Math.max(...monthlyNet);
  return (
    <section aria-labelledby="month" className="lg:col-span-4">
      <Heading id="month" href="/tutor/earnings">
        Earned this month
      </Heading>
      <p className="mt-3 font-head text-[clamp(2rem,1.5rem+1.4vw,2.75rem)] font-extrabold leading-tight tracking-tight">
        <span className="font-sans">₹</span>
        <Counter value={Math.round(month / 100)} grouped />
      </p>
      <p className="mt-1 text-sm text-muted">
        <b className="font-semibold text-success">↑ {Math.round(((month - prev) / prev) * 100)}%</b> on last month
      </p>
      <div className="mt-6 flex h-24 items-end gap-2" aria-hidden>
        {monthlyNet.map((v, i) => (
          <motion.span
            key={i}
            className={`flex-1 origin-bottom rounded-xl ${i === monthlyNet.length - 1 ? "bg-brand" : "bg-ink/8"}`}
            style={{ height: `${(v / max) * 100}%` }}
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 90, damping: 14, delay: i * 0.06 }}
          />
        ))}
      </div>
      {pending && (
        <p className="mt-4 text-sm text-muted">
          <b className="font-semibold text-ink">{money(pending.amountPaise)}</b> pending. {pending.date}
        </p>
      )}
    </section>
  );
}

/* ───────── batches ───────── */
function Batches({ now }: { now: number }) {
  return (
    <section aria-labelledby="batches">
      <Heading id="batches" href="/tutor/batches">
        My batches
      </Heading>
      <Columns cols={4}>
        {tutorBatches
          .filter((b) => b.status === "ongoing" || b.status === "upcoming")
          .map((b) => {
            const next = now ? nextSessionOf(b.id, now) : undefined;
            return (
              <Column key={b.id} href={`/tutor/batches/${b.id}`}>
                <span className="block text-lg font-semibold leading-tight">{b.name}</span>
                <span className="mb-4 mt-1 block text-sm text-muted">{next ? `Next: ${next.day === 0 ? "today" : fmtDate(now + next.day * DAY_MS)}, ${hourOf(next, now)}` : `Starts in ${b.startDay} days`}</span>
                <SeatsFill filled={b.seatsFilled} total={b.seatsTotal} min={b.status === "upcoming" ? b.minStudents : undefined} />
              </Column>
            );
          })}
      </Columns>
    </section>
  );
}
