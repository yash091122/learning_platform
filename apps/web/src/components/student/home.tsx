"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { BOY, GIRL } from "@/lib/avatars";
import { announcements, assignments, at, cancelledNotice, courseTone, leaderboard, recordings, shortCourse, testState, tests, untilText } from "@/lib/student";
import { useNow, useStored } from "@/lib/use-now";
import { ArrowRight, ChecklistIcon, ClockIcon, CloseIcon, FileIcon, VideoIcon } from "../icons";
import { Avatar, Toggle } from "../ui";
import { CourseTag, listVariants, itemVariants, Panel } from "./kit";

/* Class moved by a tutor: notice with the new time */
export function ClassChangedNotice() {
  const [hidden, setHidden] = useStored("notice-moved", false);
  return (
    <AnimatePresence>
      {!hidden && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="overflow-hidden"
          role="status"
        >
          <div className="mt-5 flex items-center gap-3 rounded-[24px] border-[1.5px] border-warning/40 bg-butter/40 p-3 pl-4">
            <ClockIcon width={20} height={20} className="shrink-0" />
            <p className="min-w-0 flex-1 text-sm">
              <span className="font-bold">{cancelledNotice.title}</span> moved from <s className="text-muted">{cancelledNotice.from}</s> to{" "}
              <span className="font-bold">{cancelledNotice.to}</span>. {cancelledNotice.reason}.
            </p>
            <button onClick={() => setHidden(true)} aria-label="Dismiss" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white/60">
              <CloseIcon width={18} height={18} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* To do: assignments due, tests open, recordings to finish */
export function TodoCard() {
  const now = useNow(60_000);
  const due = assignments.filter((a) => a.status === "pending" || a.status === "late");
  const openTests = now ? tests.filter((t) => testState(t, now) === "live") : [];
  const toWatch = recordings.filter((r) => r.watched > 0 && r.watched < 1).slice(0, 2);
  const items = [
    ...due.map((a) => ({
      key: a.id,
      href: `/dashboard/assignments/${a.id}`,
      Icon: FileIcon,
      title: a.title,
      course: a.courseId,
      meta: a.status === "late" ? "Late · still accepted" : now ? `Due ${untilText(at(now, a.dueDay, a.dueTime) - now)}` : "",
      urgent: a.status === "late" || (now > 0 && at(now, a.dueDay, a.dueTime) - now < 12 * 3600e3),
    })),
    ...openTests.map((t) => ({ key: t.id, href: `/dashboard/tests/${t.id}`, Icon: ChecklistIcon, title: t.title, course: t.courseId, meta: `Test open · ${t.durationMin} min`, urgent: false })),
    ...toWatch.map((r) => ({ key: r.id, href: `/dashboard/recordings/${r.id}`, Icon: VideoIcon, title: r.title, course: r.courseId, meta: `${Math.round(r.watched * 100)}% watched`, urgent: false })),
  ];

  return (
    <Panel aria-labelledby="todo" className="h-full">
      <div className="flex items-center justify-between">
        <h2 id="todo" className="text-xl font-extrabold tracking-tight">
          To do <span className="ml-1 text-muted">{items.length}</span>
        </h2>
        <Link href="/dashboard/assignments" className="rounded-pill px-3 py-2 text-sm font-bold text-brand-deep hover:bg-brand-soft">
          View all
        </Link>
      </div>
      {items.length ? (
        <motion.ul variants={listVariants} initial="hidden" whileInView="show" viewport={{ once: true }} className="mt-3 space-y-2">
          {items.map((it) => (
            <motion.li key={it.key} variants={itemVariants}>
              <Link href={it.href} className="group flex items-center gap-3 rounded-[22px] bg-white p-2.5 pr-3 transition-shadow hover:shadow-soft">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${it.urgent ? "bg-danger/12 text-danger" : "bg-brand-soft text-brand-deep"}`}>
                  <it.Icon width={19} height={19} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{it.title}</span>
                  <span className="flex flex-wrap items-center gap-x-2 text-xs">
                    <CourseTag id={it.course} tone={courseTone(it.course)} />
                    <span className={it.urgent ? "font-bold text-danger" : "text-muted"}>{it.meta}</span>
                  </span>
                </span>
                <ArrowRight width={18} height={18} className="shrink-0 text-muted transition-transform group-hover:translate-x-1" />
              </Link>
            </motion.li>
          ))}
        </motion.ul>
      ) : (
        <p className="mt-6 text-center text-sm text-muted">All caught up. Nice work!</p>
      )}
    </Panel>
  );
}

export function Announcements() {
  return (
    <Panel aria-labelledby="ann" className="h-full">
      <h2 id="ann" className="text-xl font-extrabold tracking-tight">
        Announcements
      </h2>
      <motion.ul variants={listVariants} initial="hidden" whileInView="show" viewport={{ once: true }} className="mt-3 space-y-3">
        {announcements.map((a) => (
          <motion.li key={a.id} variants={itemVariants} className="flex gap-3">
            {a.seed < 0 ? (
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-xs font-extrabold text-brand">Team</span>
            ) : (
              <Avatar seed={a.from.startsWith("Neha") ? GIRL(0) : BOY(0)} size={40} ring={false} />
            )}
            <div className="min-w-0 rounded-[20px] rounded-tl-md bg-white px-4 py-3">
              <p className="flex flex-wrap items-center gap-x-2 text-xs">
                <span className="font-bold">{a.from}</span>
                {a.course && <span className="text-muted">· {shortCourse(a.course)}</span>}
                <span className="text-muted">· {a.ago}</span>
              </p>
              <p className="mt-1 text-sm">{a.text}</p>
            </div>
          </motion.li>
        ))}
      </motion.ul>
    </Panel>
  );
}

/* Rating of students (P2): only shown to students who opt in */
export function Leaderboard() {
  const [optIn, setOptIn] = useStored("leaderboard-opt-in", false);
  const [showAll, setShowAll] = useState(false);
  const rows = showAll ? leaderboard : leaderboard.slice(0, 5);
  return (
    <section aria-labelledby="lb" className="relative overflow-hidden rounded-card bg-ink p-5 text-white sm:p-6">
      <span aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet/30 blur-3xl" />
      <div className="relative flex items-center justify-between gap-3">
        <div>
          <h2 id="lb" className="text-xl font-extrabold tracking-tight">
            Batch leaderboard
          </h2>
          <p className="text-xs text-white/55">Points from attendance, tests and assignments</p>
        </div>
        <Toggle on={optIn} onChange={() => setOptIn(!optIn)} label="Show me on the leaderboard" />
      </div>
      <AnimatePresence mode="wait" initial={false}>
        {optIn ? (
          <motion.ol key="on" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="relative mt-4 space-y-1.5">
            {rows.map((r, i) => (
              <motion.li
                key={r.name}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className={`flex items-center gap-3 rounded-pill p-1.5 pr-4 ${r.me ? "bg-brand text-ink" : "bg-white/[0.06]"}`}
              >
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold ${i < 3 ? "bg-butter text-ink" : r.me ? "bg-ink text-white" : "bg-white/10"}`}>{i + 1}</span>
                <Avatar seed={r.girl ? GIRL(r.seed) : BOY(r.seed)} size={30} ring={false} />
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{r.me ? "You" : r.name}</span>
                <span className="text-sm font-extrabold tabular-nums">{r.pts.toLocaleString("en-IN")}</span>
              </motion.li>
            ))}
            <li>
              <button onClick={() => setShowAll(!showAll)} className="mt-1 min-h-11 w-full rounded-pill text-sm font-bold text-white/70 hover:bg-white/5 hover:text-white">
                {showAll ? "Show top 5" : "Show top 10"}
              </button>
            </li>
          </motion.ol>
        ) : (
          <motion.p key="off" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative mt-4 rounded-[20px] bg-white/[0.06] p-4 text-sm text-white/75">
            You are hidden from the leaderboard. Turn it on to see where you stand and let batchmates see your name and points.
          </motion.p>
        )}
      </AnimatePresence>
    </section>
  );
}

/* Horizontal course strip (snap scroll) */
export function CourseStrip({ children }: { children: ReactNode }) {
  return <div className="no-scrollbar -mx-4 mt-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-3">{children}</div>;
}

