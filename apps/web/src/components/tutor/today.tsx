"use client";

/* T-01 Tutor dashboard (Today): what do I teach today, and what needs my attention. */

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { DAY_MS, fmtDate, fmtTime } from "@/lib/student";
import {
  adminNotes,
  batchCourse,
  batchEarnings,
  canGoLive,
  getTBatch,
  isLowEnrollment,
  monthlyNet,
  payouts,
  sessionStart,
  tutorBatches,
  tutorSessions,
  type TSession,
} from "@/lib/tutor";
import { useNow } from "@/lib/use-now";
import { ArrowRight, BellIcon, ChartIcon, ChatIcon, ChecklistIcon, ClockIcon, FileIcon, UsersIcon } from "../icons";
import { Counter, RollingDigits } from "../motion";
import { Chip, Panel, itemVariants, listVariants } from "../student/kit";
import { BatchCard, money, TutorGreeting, useDoubts, useToGrade } from "./kit";

const WEEK = 7;

export function TutorToday() {
  const now = useNow(1000);
  const today = tutorSessions.filter((s) => s.day === 0 && s.status === "scheduled").sort((a, b) => a.time.localeCompare(b.time));
  const later = tutorSessions.filter((s) => s.day > 0 && s.status === "scheduled").sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));

  return (
    <div className="space-y-6">
      <TutorGreeting note={today.length ? `You teach ${today.length} ${today.length === 1 ? "class" : "classes"} today` : "No classes today. Time to plan ahead."} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {today.length ? <TodayClasses list={today} now={now} /> : <NoClassToday next={later[0]} now={now} />}
        </div>
        <div className="lg:col-span-4">
          <NeedsAttention />
        </div>
      </div>

      <WeekStrip now={now} />

      <section aria-labelledby="my-batches">
        <div className="mb-3 flex items-end justify-between">
          <h2 id="my-batches" className="text-xl font-extrabold">
            My batches
          </h2>
          <Link href="/tutor/batches" className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-brand-deep">
            All batches <ArrowRight width={15} height={15} />
          </Link>
        </div>
        <motion.ul variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tutorBatches
            .filter((b) => b.status === "ongoing" || b.status === "upcoming")
            .map((b) => (
              <motion.li key={b.id} variants={itemVariants}>
                <BatchCard b={b} now={now} />
              </motion.li>
            ))}
        </motion.ul>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Earnings />
        <Panel className="lg:col-span-5" aria-labelledby="admin-notes">
          <h2 id="admin-notes" className="flex items-center gap-2 text-lg font-extrabold">
            <BellIcon width={18} height={18} /> From the team
          </h2>
          <ul className="mt-3 space-y-2">
            {adminNotes.map((a) => (
              <li key={a.id} className="rounded-2xl bg-white p-3 text-sm">
                <span className="block text-xs font-bold text-muted">{a.ago}</span>
                {a.text}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

/* ───────── today's classes ───────── */
function TodayClasses({ list, now }: { list: TSession[]; now: number }) {
  const [first, ...rest] = list;
  const b = getTBatch(first.batchId)!;
  const start = sessionStart(first, now);
  const until = start - now;
  const open = now > 0 && canGoLive(first, now);
  const hms = until > 0 ? [Math.floor(until / 3600e3), Math.floor((until % 3600e3) / 60e3), Math.floor((until % 60e3) / 1000)].map((n) => String(n).padStart(2, "0")).join(":") : "00:00:00";

  return (
    <section aria-labelledby="today" className="space-y-3">
      <motion.article
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative isolate overflow-hidden rounded-card bg-ink p-6 text-white sm:p-7"
      >
        <motion.span aria-hidden className="absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full bg-brand/30 blur-3xl" animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 6, repeat: Infinity }} />
        <h2 id="today" className="text-xs font-bold uppercase tracking-wider text-white/55">
          Today&apos;s classes
        </h2>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-brand">
              {batchCourse(b).title} · {b.name}
            </p>
            <p className="mt-1 text-[clamp(1.5rem,1.2rem+1.2vw,2.25rem)] font-extrabold leading-tight tracking-tight">{first.topic || "Topic not set"}</p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/70">
              <span className="inline-flex items-center gap-1.5">
                <ClockIcon width={15} height={15} /> {now ? fmtTime(start) : first.time} · {first.durationMin} min
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UsersIcon width={15} height={15} /> {b.seatsFilled} enrolled
              </span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold uppercase tracking-wider text-white/50">{until > 0 ? "Starts in" : "Class time"}</p>
            <p className="text-4xl font-extrabold tabular-nums">{until > 0 ? <RollingDigits value={hms} /> : "Now"}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {open ? (
            <Link href={`/tutor/sessions/${first.id}`} className="inline-flex min-h-14 items-center gap-2 rounded-pill bg-live px-7 font-extrabold text-white shadow-[0_14px_30px_-10px_var(--color-live)]">
              <span className="relative h-2.5 w-2.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-white/70" />
                <span className="absolute inset-0 rounded-full bg-white" />
              </span>
              Go live
            </Link>
          ) : (
            <span className="inline-flex min-h-14 items-center rounded-pill bg-white/10 px-6 font-bold text-white/70">Go live opens 15 min before</span>
          )}
          <Link href={`/tutor/sessions/${first.id}`} className="inline-flex min-h-12 items-center rounded-pill px-4 text-sm font-bold text-white/80 hover:bg-white/10">
            Set up class
          </Link>
        </div>
      </motion.article>
      {rest.map((s) => {
        const rb = getTBatch(s.batchId)!;
        return (
          <Link key={s.id} href={`/tutor/sessions/${s.id}`} className="flex items-center gap-4 rounded-[28px] bg-white/80 p-4 transition-transform hover:-translate-y-0.5">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand-soft text-sm font-extrabold text-brand-deep">{s.time}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{s.topic || "Topic not set"}</span>
              <span className="block truncate text-sm text-muted">
                {rb.name} · {rb.seatsFilled} enrolled
              </span>
            </span>
            <ArrowRight width={18} height={18} />
          </Link>
        );
      })}
    </section>
  );
}

function NoClassToday({ next, now }: { next?: TSession; now: number }) {
  return (
    <Panel className="flex h-full flex-col justify-center text-center">
      <p className="text-5xl" aria-hidden>
        ☕
      </p>
      <h2 className="mt-3 text-xl font-extrabold">No classes today</h2>
      <p className="mt-1 text-muted">{next && now ? `Your next class is on ${fmtDate(now + next.day * DAY_MS)} at ${next.time}.` : "Nothing is scheduled yet."}</p>
    </Panel>
  );
}

/* ───────── needs attention ───────── */
function NeedsAttention() {
  const toGrade = useToGrade().length;
  const { unanswered } = useDoubts();
  const missing = tutorSessions.filter((s) => s.status === "scheduled" && s.day >= 0 && s.day < WEEK && (!s.topic || !s.materials)).length;
  const low = tutorBatches.filter(isLowEnrollment);
  const items = [
    { n: toGrade, label: "submissions to grade", href: "/tutor/assignments", Icon: ChecklistIcon, tone: "bg-brand-soft text-brand-deep" },
    { n: unanswered.length, label: "unanswered doubts", href: "/tutor/doubts", Icon: ChatIcon, tone: "bg-violet-soft text-violet-deep" },
    { n: missing, label: "classes missing a topic or materials", href: "/tutor/batches/tb1", Icon: FileIcon, tone: "bg-butter/60 text-ink" },
    ...low.map((b) => ({ n: b.minStudents - b.seatsFilled, label: `more students needed in ${b.name}`, href: `/tutor/batches/${b.id}`, Icon: UsersIcon, tone: "bg-blush/60 text-ink" })),
  ].filter((i) => i.n > 0);

  return (
    <Panel className="h-full" aria-labelledby="attention">
      <h2 id="attention" className="text-lg font-extrabold">
        Needs attention
      </h2>
      {items.length ? (
        <motion.ul variants={listVariants} initial="hidden" animate="show" className="mt-3 space-y-2">
          {items.map((i) => (
            <motion.li key={i.label} variants={itemVariants}>
              <Link href={i.href} className="group flex min-h-14 items-center gap-3 rounded-2xl bg-white p-2.5 pr-3 transition-colors hover:bg-app">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${i.tone}`}>
                  <i.Icon width={17} height={17} />
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <b className="text-lg font-extrabold">{i.n}</b> {i.label}
                </span>
                <ArrowRight width={16} height={16} className="shrink-0 transition-transform group-hover:translate-x-1" />
              </Link>
            </motion.li>
          ))}
        </motion.ul>
      ) : (
        <p className="mt-4 rounded-2xl bg-mint/30 p-4 text-sm font-semibold">All caught up. Nice work! 🎉</p>
      )}
    </Panel>
  );
}

/* ───────── next 7 days ───────── */
function WeekStrip({ now }: { now: number }) {
  const [sel, setSel] = useState(0);
  const days = Array.from({ length: WEEK }, (_, d) => ({ d, list: tutorSessions.filter((s) => s.day === d && s.status === "scheduled").sort((a, b) => a.time.localeCompare(b.time)) }));
  const fmt = (d: number, o: Intl.DateTimeFormatOptions) => (now ? new Intl.DateTimeFormat("en-IN", o).format(now + d * DAY_MS) : "");
  return (
    <Panel aria-labelledby="week">
      <h2 id="week" className="text-lg font-extrabold">
        Next 7 days
      </h2>
      <div role="tablist" aria-label="Pick a day" className="mt-3 grid grid-cols-7 gap-1.5">
        {days.map(({ d, list }) => (
          <button
            key={d}
            role="tab"
            aria-selected={sel === d}
            onClick={() => setSel(d)}
            className={`relative flex min-h-16 flex-col items-center justify-center rounded-2xl text-sm transition-colors ${sel === d ? "text-white" : "bg-white hover:bg-app"}`}
          >
            {sel === d && <motion.span layoutId="week-day" className="absolute inset-0 rounded-2xl bg-ink" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
            <span className={`relative text-[11px] font-bold ${sel === d ? "text-white/60" : "text-muted"}`}>{d === 0 ? "Today" : fmt(d, { weekday: "short" })}</span>
            <span className="relative text-lg font-extrabold">{fmt(d, { day: "numeric" })}</span>
            <span className="relative flex h-1.5 gap-0.5">
              {list.map((s) => (
                <span key={s.id} className="h-1.5 w-1.5 rounded-full bg-brand" />
              ))}
            </span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.ul key={sel} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 space-y-2">
          {days[sel].list.length ? (
            days[sel].list.map((s) => {
              const b = getTBatch(s.batchId)!;
              return (
                <li key={s.id}>
                  <Link href={`/tutor/sessions/${s.id}`} className="flex min-h-14 items-center gap-3 rounded-2xl bg-white p-3 text-sm hover:bg-app">
                    <span className="w-14 shrink-0 font-extrabold">{s.time}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{s.topic || "Topic not set"}</span>
                      <span className="block truncate text-muted">{b.name}</span>
                    </span>
                    {!s.topic && <Chip tone="danger">No topic</Chip>}
                    {s.topic && !s.materials && <Chip tone="butter">No materials</Chip>}
                  </Link>
                </li>
              );
            })
          ) : (
            <li className="rounded-2xl bg-white p-4 text-center text-sm text-muted">No classes this day</li>
          )}
        </motion.ul>
      </AnimatePresence>
    </Panel>
  );
}

/* ───────── earnings snapshot ───────── */
function Earnings() {
  const month = monthlyNet[monthlyNet.length - 1];
  const prev = monthlyNet[monthlyNet.length - 2];
  const pending = payouts.find((p) => p.status === "pending");
  const max = Math.max(...monthlyNet);
  const live = tutorBatches.filter((b) => b.status === "ongoing").reduce((s, b) => s + batchEarnings(b).net, 0);
  return (
    <Link href="/tutor/earnings" className="group relative isolate overflow-hidden rounded-card border-[1.5px] border-brand-deep bg-brand p-6 transition-transform hover:-translate-y-1 lg:col-span-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-bold">
            <ChartIcon width={16} height={16} /> Earned this month
          </p>
          <p className="mt-2 text-4xl font-extrabold tracking-tight">
            ₹<Counter value={Math.round(month / 100)} grouped />
          </p>
          <p className="mt-1 text-sm font-semibold text-ink/70">↑ {Math.round(((month - prev) / prev) * 100)}% on last month · {money(live)} from live batches</p>
        </div>
        {pending && (
          <div className="rounded-2xl bg-white/50 px-4 py-3 text-right">
            <p className="text-xs font-bold text-ink/65">Pending payout</p>
            <p className="text-xl font-extrabold">{money(pending.amountPaise)}</p>
            <p className="text-xs text-ink/65">{pending.date}</p>
          </div>
        )}
      </div>
      <div className="mt-5 flex h-20 items-end gap-2" aria-hidden>
        {monthlyNet.map((v, i) => (
          <motion.span
            key={i}
            className={`flex-1 rounded-t-xl ${i === monthlyNet.length - 1 ? "bg-ink" : "bg-white/50"}`}
            initial={{ height: 0 }}
            animate={{ height: `${(v / max) * 100}%` }}
            transition={{ type: "spring", stiffness: 80, damping: 14, delay: 0.2 + i * 0.05 }}
          />
        ))}
      </div>
    </Link>
  );
}
