"use client";

/* Building blocks shared by the Part E tutor screens. */

import Link from "next/link";
import { motion } from "motion/react";
import { rupees } from "@/lib/site";
import { DAY_MS, fmtDate, fmtTime } from "@/lib/student";
import { batchCourse, nextSessionOf, submissions, tutorDoubts, type BatchStatus, type CourseStatus, type Submission, type TBatch, type TDoubt } from "@/lib/tutor";
import { useStored } from "@/lib/use-now";
import { CalendarIcon, ChevronRight, UsersIcon } from "../icons";
import { Chip, type ChipTone } from "../student/kit";
import { Glass } from "../glass";

export const BATCH_CHIP: Record<BatchStatus, [ChipTone, string]> = {
  draft: ["muted", "Draft"],
  upcoming: ["violet", "Upcoming"],
  ongoing: ["mint", "Ongoing"],
  completed: ["ink", "Completed"],
};
export const COURSE_CHIP: Record<CourseStatus, [ChipTone, string]> = {
  draft: ["muted", "Draft"],
  pending: ["butter", "Pending approval"],
  published: ["mint", "Published"],
  rejected: ["danger", "Changes needed"],
  archived: ["ink", "Archived"],
};
export const TONE_BG: Record<string, string> = { dark: "bg-[linear-gradient(150deg,var(--color-ink-2),var(--color-ink))] text-white", violet: "bg-[linear-gradient(150deg,var(--color-butter),var(--color-blush))] text-ink", peach: "bg-[linear-gradient(150deg,var(--color-brand-soft),var(--color-blush))] text-ink", mint: "bg-[linear-gradient(150deg,var(--color-violet-soft),var(--color-butter))] text-ink" };

export const money = rupees;
export const when = (t: number) => `${fmtDate(t)}, ${fmtTime(t)}`;

/* Grades and doubt replies are kept locally until the API exists */
export type Grade = { marks: number; feedback: string; rubric: number[]; status: "graded" | "returned" };
export function useGrades() {
  return useStored<Record<string, Grade>>("tutor-grades", {});
}
export function gradeOf(sub: Submission, grades: Record<string, Grade>): Grade | undefined {
  return grades[sub.id] ?? (sub.marks !== undefined ? { marks: sub.marks, feedback: sub.feedback ?? "", rubric: [], status: "graded" } : undefined);
}
export function useToGrade() {
  const [grades] = useGrades();
  return submissions.filter((s) => !gradeOf(s, grades));
}
export type DoubtState = Record<string, { status: TDoubt["status"]; replies: TDoubt["replies"] }>;
export function useDoubts() {
  const [state, setState] = useStored<DoubtState>("tutor-doubts", {});
  const list = tutorDoubts.map((d) => (state[d.id] ? { ...d, ...state[d.id] } : d));
  return { list, unanswered: list.filter((d) => d.status === "unanswered"), save: (id: string, v: DoubtState[string]) => setState({ ...state, [id]: v }) };
}

export function SeatsFill({ filled, total, min, dark }: { filled: number; total: number; min?: number; dark?: boolean }) {
  const low = min !== undefined && filled < min;
  return (
    <div>
      <div className={`relative h-2 overflow-hidden rounded-pill ${dark ? "bg-white/15" : "bg-ink/8"}`} role="progressbar" aria-valuenow={filled} aria-valuemin={0} aria-valuemax={total} aria-label="Seats filled">
        <motion.div className={`h-full rounded-pill ${low ? "bg-warning" : "bg-brand"}`} initial={{ width: 0 }} animate={{ width: `${(filled / total) * 100}%` }} transition={{ type: "spring", stiffness: 60, damping: 16, delay: 0.15 }} />
        {min !== undefined && <span aria-hidden className={`absolute inset-y-0 w-0.5 ${dark ? "bg-white/60" : "bg-ink/40"}`} style={{ left: `${(min / total) * 100}%` }} />}
      </div>
      <p className={`mt-1.5 flex justify-between text-xs font-semibold ${dark ? "text-white/60" : "text-muted"}`}>
        <span>
          {filled}/{total} seats
        </span>
        {low && <span className="text-warning">Needs {min! - filled} more to run</span>}
      </p>
    </div>
  );
}

export function BatchCard({ b, now }: { b: TBatch; now: number }) {
  const c = batchCourse(b);
  const next = now ? nextSessionOf(b.id, now) : undefined;
  const [tone, label] = BATCH_CHIP[b.status];
  return (
    <Link href={`/tutor/batches/${b.id}`} className="wob relative group block h-full rounded-card p-5 transition-transform hover:-translate-y-1">
      <Glass most={32} />
      <div className="flex items-start justify-between gap-3">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${TONE_BG[c.thumb] ?? TONE_BG.violet}`}>
          <UsersIcon width={18} height={18} />
        </span>
        <Chip tone={tone}>{label}</Chip>
      </div>
      <p className="mt-3 text-xs font-bold uppercase tracking-wider text-muted">{c.title}</p>
      <p className="text-lg font-extrabold leading-tight">{b.name}</p>
      <div className="mt-4">
        <SeatsFill filled={b.seatsFilled} total={b.seatsTotal} min={b.status === "upcoming" ? b.minStudents : undefined} />
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
        <CalendarIcon width={14} height={14} />
        {next ? `Next: ${next.day === 0 ? "Today" : fmtDate(now + next.day * DAY_MS)}, ${next.time}` : b.status === "upcoming" ? `Starts in ${b.startDay} days` : b.status === "draft" ? "Not published yet" : "All classes done"}
        <ChevronRight width={16} height={16} className="ml-auto transition-transform group-hover:translate-x-1" />
      </p>
    </Link>
  );
}
