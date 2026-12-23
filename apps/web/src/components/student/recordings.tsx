"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { courses, type Tone } from "@/lib/data";
import { clock, courseTone, recordings, type Recording } from "@/lib/student";
import { useStored } from "@/lib/use-now";
import { CheckIcon, ClockIcon, PlayIcon } from "../icons";
import { Button, EmptyState } from "../kit";
import { Bar, Chip, CourseTag, PillTabs, SearchBox } from "./kit";

const FILTERS = ["All", "Not watched", "Watched"] as const;
const THUMB: Record<Tone, string> = {
  dark: "bg-[linear-gradient(135deg,var(--color-ink),var(--color-ink-2))] text-white",
  violet: "bg-[linear-gradient(135deg,var(--color-violet),var(--color-violet-deep))] text-white",
  peach: "bg-[linear-gradient(135deg,var(--color-brand),var(--color-brand-deep))] text-ink",
  mint: "bg-[linear-gradient(135deg,var(--color-mint),var(--color-success))] text-ink",
};

/* Watch progress saved by the player, merged over the mock data */
export function useWatchProgress() {
  return useStored<Record<string, number>>("watch-pos", {});
}
export const watchedShare = (r: Recording, pos: Record<string, number>) => (pos[r.id] !== undefined ? Math.max(r.watched, pos[r.id] / r.secs) : r.watched);

export function RecordingList({ courseId }: { courseId?: string }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [course, setCourse] = useState(courseId ?? "all");
  const [pos] = useWatchProgress();

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return recordings
      .filter((r) => (course === "all" || r.courseId === course) && (!s || r.title.toLowerCase().includes(s) || r.module.toLowerCase().includes(s)))
      .filter((r) => {
        const w = watchedShare(r, pos);
        return filter === "All" || (filter === "Watched" ? w >= 0.95 : w < 0.95);
      })
      .sort((a, b) => a.daysAgo - b.daysAgo);
  }, [q, filter, course, pos]);

  const enrolled = courses.filter((c) => recordings.some((r) => r.courseId === c.id));

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBox value={q} onChange={setQ} placeholder="Search recordings" label="Search recordings" />
        <PillTabs tabs={FILTERS} value={filter} onChange={setFilter} label="Watch status" />
      </div>
      {!courseId && (
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ id: "all", title: "All courses" }, ...enrolled].map((c) => (
            <button
              key={c.id}
              onClick={() => setCourse(c.id)}
              aria-pressed={course === c.id}
              className={`min-h-11 shrink-0 rounded-pill border-[1.5px] px-4 text-sm font-semibold transition-colors ${course === c.id ? "border-ink bg-ink text-white" : "border-line bg-white/70 hover:border-ink/30"}`}
            >
              {c.id === "all" ? c.title : courses.find((x) => x.id === c.id)?.title.split(":")[0]}
            </button>
          ))}
        </div>
      )}

      {list.length ? (
        <motion.ul layout className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.map((r, i) => (
              <motion.li
                key={r.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 260, damping: 24, delay: Math.min(i, 8) * 0.04 }}
              >
                <RecordingCard r={r} watched={watchedShare(r, pos)} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      ) : (
        <div className="mt-6">
          <EmptyState
            title={q || filter !== "All" ? "No recordings match" : "No recordings yet"}
            body={q || filter !== "All" ? "Try another word or filter." : "Recordings appear here a few minutes after each live class ends."}
            action={
              q || filter !== "All" ? (
                <Button
                  variant="dark"
                  onClick={() => {
                    setQ("");
                    setFilter("All");
                  }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        </div>
      )}
    </div>
  );
}

export function RecordingCard({ r, watched }: { r: Recording; watched: number }) {
  const tone = courseTone(r.courseId);
  const done = watched >= 0.95;
  return (
    <Link
      href={`/dashboard/recordings/${r.id}`}
      className="group block h-full rounded-[28px] border-[1.5px] border-white bg-white/80 p-2 shadow-[0_18px_40px_-32px_rgb(43_45_51/0.5)] transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-lift"
    >
      <div className={`relative isolate aspect-video overflow-hidden rounded-[22px] ${THUMB[tone]}`}>
        <svg aria-hidden viewBox="0 0 200 120" className="absolute inset-0 -z-10 h-full w-full fill-none stroke-current opacity-15">
          <path d="M-10 90c40-50 80 10 120-30s60-40 100-20" strokeWidth="14" strokeLinecap="round" />
        </svg>
        <p className="absolute left-4 top-3 text-[11px] font-bold uppercase tracking-wider opacity-70">Class {String(r.n).padStart(2, "0")}</p>
        <span className="absolute inset-0 grid place-items-center">
          {r.processing ? (
            <span className="rounded-pill bg-white/90 px-3 py-1.5 text-xs font-bold text-ink">Processing…</span>
          ) : (
            <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-ink shadow-soft transition-transform duration-500 ease-(--ease-spring) group-hover:scale-110">
              <PlayIcon width={20} height={20} className="translate-x-[1px]" />
            </span>
          )}
        </span>
        <span className="absolute bottom-3 right-3 rounded-pill bg-ink/70 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white backdrop-blur">{clock(r.secs)}</span>
        {done && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-pill bg-mint px-2 py-0.5 text-[11px] font-bold text-ink">
            <CheckIcon width={11} height={11} strokeWidth={3} /> Watched
          </span>
        )}
      </div>
      <div className="px-2 pb-2 pt-3">
        <p className="truncate font-extrabold">{r.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
          <CourseTag id={r.courseId} tone={tone} />
          <span>· {r.daysAgo === 1 ? "Yesterday" : `${r.daysAgo} days ago`}</span>
        </p>
        <div className="mt-3 flex items-center gap-2">
          <Bar value={watched} tone={done ? "mint" : "brand"} className="flex-1" label={`${Math.round(watched * 100)}% watched`} />
          <span className="text-[11px] font-bold tabular-nums text-muted">{Math.round(watched * 100)}%</span>
        </div>
        {r.processing && (
          <Chip tone="butter" className="mt-2">
            <ClockIcon width={11} height={11} /> Ready in a few minutes
          </Chip>
        )}
      </div>
    </Link>
  );
}
