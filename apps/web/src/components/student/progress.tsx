"use client";

/* S-14 Progress: one subject filter drives every card on the page. */

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { courses } from "@/lib/data";
import { assignments, attendanceByCourse, badges, PAST_ANSWERS, score, shortCourse, streak, tests, totalMarks } from "@/lib/student";
import { AwardIcon, BoltIcon, CalendarIcon, ChecklistIcon, LockIcon, StarIcon, TargetIcon } from "../icons";
import { Counter } from "../motion";
import { RatingCard, WeeklyChart } from "../progress-widgets";
import { Bar, COURSE_ICON, Panel, PillTabs } from "./kit";
import { Glass } from "../glass";
import { Leaderboard } from "./leaderboard";

const RING_TONE = { dark: "var(--color-ink)", violet: "var(--color-violet)", peach: "var(--color-brand)", mint: "var(--color-success)" } as const;

export function Ring({ value, size = 88, stroke = 9, color = "var(--color-brand)", children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: Math.max(0.001, Math.min(1, value)) }}
          transition={{ type: "spring", stiffness: 40, damping: 14, delay: 0.1 }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center">{children}</span>
    </span>
  );
}

export function ProgressView() {
  const mine = courses.filter((c) => c.status !== "upcoming");
  const TABS = ["All subjects", ...mine.map((c) => shortCourse(c.id))] as const;
  const [tab, setTab] = useState<string>("All subjects");
  const picked = mine.filter((c) => tab === "All subjects" || shortCourse(c.id) === tab);
  const ids = new Set(picked.map((c) => c.id));

  const done = picked.reduce((s, c) => s + c.lessonsDone, 0);
  const total = picked.reduce((s, c) => s + c.lessonsTotal, 0) || 1;
  const attendance = Math.round(picked.reduce((s, c) => s + (attendanceByCourse[c.id] ?? 0), 0) / (picked.length || 1));
  const asg = assignments.filter((a) => ids.has(a.courseId));
  const asgDone = asg.filter((a) => a.status === "submitted" || a.status === "graded").length;
  const tst = tests.filter((t) => ids.has(t.courseId));
  const tstDone = tst.filter((t) => t.attemptsUsed > 0).length;
  const results = tst
    .filter((t) => PAST_ANSWERS[t.id])
    .map((t) => ({ t, pct: score(t, PAST_ANSWERS[t.id].answers).got / totalMarks(t) }));

  return (
    <>
      <PillTabs tabs={TABS} value={tab} onChange={setTab} label="Subject" className="mb-5" />

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
          {/* overall */}
          <section aria-label="Overall progress" className="relative isolate flex flex-col justify-between gap-6 overflow-hidden rounded-card bg-ink p-6 text-white lg:col-span-5">
            <span aria-hidden className="absolute -right-16 -top-16 -z-10 h-56 w-56 rounded-full bg-violet/40 blur-3xl" />
            <p className="text-sm font-semibold text-white/65">{tab === "All subjects" ? "All your courses" : tab}</p>
            <div className="mt-4 flex items-center gap-5">
              <Ring value={done / total} size={128} stroke={12} color="var(--color-brand)">
                <span className="text-center">
                  <span className="block text-3xl font-extrabold">
                    <Counter value={Math.round((done / total) * 100)} />%
                  </span>
                  <span className="text-[11px] text-white/60">complete</span>
                </span>
              </Ring>
              <div className="min-w-0">
                <p className="text-4xl font-extrabold leading-none">
                  {done}
                  <span className="text-lg text-white/50">/{total}</span>
                </p>
                <p className="mt-1 text-sm text-white/65">lessons done</p>
              </div>
            </div>
            <ul className="flex flex-wrap gap-2 text-xs font-bold">
              <li className="rounded-pill bg-white/10 px-3 py-1.5">{picked.filter((c) => c.status === "ongoing").length} ongoing</li>
              <li className="rounded-pill bg-white/10 px-3 py-1.5">{picked.filter((c) => c.status === "completed").length} completed</li>
              <li className="rounded-pill bg-brand px-3 py-1.5 text-ink">{total - done} classes to go</li>
            </ul>
          </section>

          {/* stat tiles */}
          <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:col-span-7">
            <Stat Icon={CalendarIcon} tone="bg-violet-soft text-violet-deep" label="Attendance" value={attendance} unit="%" note={attendance >= 75 ? "On track for certificate" : "75% needed for certificate"} warn={attendance < 75} />
            <Stat Icon={ChecklistIcon} tone="bg-brand-soft text-brand-deep" label="Assignments" value={asgDone} unit={`/${asg.length}`} note="submitted" />
            <Stat Icon={TargetIcon} tone="bg-mint/40 text-ink" label="Tests" value={tstDone} unit={`/${tst.length}`} note="attempted" />
            <section className="rounded-card border-[1.5px] border-brand-deep bg-brand p-4 sm:p-5">
              <p className="flex items-center gap-2 text-sm font-bold">
                <BoltIcon width={16} height={16} /> Study streak
              </p>
              <p className="mt-2 text-4xl font-extrabold leading-none">
                <Counter value={streak.days} />
                <span className="text-base"> days</span>
              </p>
              <ul className="mt-3 flex gap-1" aria-label="This week">
                {streak.week.map((on, i) => (
                  <motion.li
                    key={i}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2 + i * 0.05, type: "spring", stiffness: 400, damping: 15 }}
                    className={`h-2.5 flex-1 rounded-pill ${on ? "bg-ink" : "bg-white/50"}`}
                    aria-label={`${"MTWTFSS"[i]}: ${on ? "learned" : "missed"}`}
                  />
                ))}
              </ul>
              <p className="mt-2 text-xs font-semibold text-ink/70">Best: {streak.best} days</p>
            </section>
          </div>

          {/* course rings */}
          <Panel className="lg:col-span-12" aria-labelledby="by-course">
            <h2 id="by-course" className="text-lg font-extrabold">
              By course
            </h2>
            <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {picked.map((c, i) => {
                const Icon = COURSE_ICON[c.icon];
                const att = attendanceByCourse[c.id] ?? 0;
                return (
                  <motion.li key={c.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                    <Link href={`/dashboard/courses/${c.id}`} className="flex items-center gap-4 rounded-3xl bg-white p-4 transition-transform hover:-translate-y-0.5">
                      <Ring value={c.lessonsDone / c.lessonsTotal} size={72} stroke={8} color={RING_TONE[c.tone]}>
                        <Icon width={22} height={22} />
                      </Ring>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{shortCourse(c.id)}</span>
                        <span className="block text-sm text-muted">
                          {c.lessonsDone}/{c.lessonsTotal} lessons · {Math.round((c.lessonsDone / c.lessonsTotal) * 100)}%
                        </span>
                        <span className="mt-2 flex items-center gap-2 text-xs text-muted">
                          <Bar value={att / 100} tone={att >= 75 ? "mint" : "danger"} className="flex-1" label={`Attendance ${att}%`} />
                          {att}%
                        </span>
                      </span>
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
          </Panel>

          <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-8">
            <WeeklyChart />
            <Leaderboard />
          </div>
          <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-4">
            <RatingCard />

          {/* tests */}
          <Panel aria-labelledby="scores">
            <h2 id="scores" className="text-lg font-extrabold">
              Test scores
            </h2>
            {results.length ? (
              <ul className="mt-4 space-y-3">
                {results.map(({ t, pct }) => (
                  <li key={t.id}>
                    <Link href={`/dashboard/tests/${t.id}/result`} className="block rounded-2xl p-2 hover:bg-white">
                      <span className="flex justify-between gap-3 text-sm">
                        <span className="truncate font-bold">{t.title}</span>
                        <span className="font-extrabold tabular-nums">{Math.round(pct * 100)}%</span>
                      </span>
                      <Bar value={pct} tone={pct >= 0.7 ? "mint" : pct >= 0.4 ? "brand" : "danger"} className="mt-2" label={`${t.title} score`} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-muted">
                No finished tests here yet.{" "}
                <Link href="/dashboard/tests" className="font-bold text-brand-deep underline underline-offset-2">
                  See open tests
                </Link>
              </p>
            )}
          </Panel>

          {/* badges */}
          <Panel aria-labelledby="badges">
            <h2 id="badges" className="text-lg font-extrabold">
              Badges
            </h2>
            <ul className="mt-4 grid grid-cols-3 gap-3">
              {badges.map((b, i) => (
                <motion.li
                  key={b.id}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={b.earned ? { rotate: [0, -8, 8, 0] } : {}}
                  transition={{ delay: i * 0.05, type: "spring", stiffness: 300, damping: 16 }}
                  className="text-center"
                  title={b.note}
                >
                  <span className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${b.earned ? "bg-butter text-ink shadow-soft" : "bg-ink/5 text-muted"}`}>
                    {b.earned ? <AwardIcon width={24} height={24} /> : <LockIcon width={18} height={18} />}
                  </span>
                  <span className={`mt-2 block text-xs font-bold ${b.earned ? "" : "text-muted"}`}>{b.label}</span>
                  <span className="sr-only">{b.earned ? "Earned. " : "Locked. "}{b.note}</span>
                </motion.li>
              ))}
            </ul>
            <p className="mt-4 flex items-center gap-1.5 text-xs text-muted">
              <StarIcon width={12} height={12} /> {badges.filter((b) => b.earned).length} of {badges.length} earned
            </p>
          </Panel>
          </div>
        </motion.div>
      </AnimatePresence>
    </>
  );
}

function Stat({ Icon, tone, label, value, unit, note, warn }: { Icon: typeof CalendarIcon; tone: string; label: string; value: number; unit: string; note: string; warn?: boolean }) {
  return (
    <section className="wob relative rounded-card p-4 sm:p-5">
      <Glass most={32} />
      <p className="flex items-center gap-2 text-sm font-bold">
        <span className={`grid h-8 w-8 place-items-center rounded-xl ${tone}`}>
          <Icon width={16} height={16} />
        </span>
        {label}
      </p>
      <p className="mt-3 text-4xl font-extrabold leading-none">
        <Counter value={value} />
        <span className="text-base text-muted">{unit}</span>
      </p>
      <p className={`mt-2 text-xs font-semibold ${warn ? "text-danger" : "text-muted"}`}>{note}</p>
    </section>
  );
}
