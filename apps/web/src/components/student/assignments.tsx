"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState, type MouseEvent } from "react";
import { assignments, at, courseById, courseTone, fmtDateTime, untilText, type Assignment, type AssignmentStatus } from "@/lib/student";
import { useNow, useStored } from "@/lib/use-now";
import { ArrowRight, CheckIcon, ClockIcon, FileIcon, LockIcon } from "../icons";
import { Button, Dialog, EmptyState, Field, TextArea, useToast } from "../kit";
import { burstConfetti } from "../motion";
import { Chip, CourseTag, itemVariants, listVariants, Panel, PillTabs, type ChipTone } from "./kit";
import { Uploader, uploadsDone, type UpFile } from "./uploader";

/* What the student has done locally (the API stores this per user) */
type Local = { text: string; link: string; files: UpFile[]; submittedAt?: number; late?: boolean };
const EMPTY: Local = { text: "", link: "", files: [] };
export const useLocalWork = (id: string) => useStored<Local>(`asg-${id}`, EMPTY);

/* Effective status after local submits */
function statusOf(a: Assignment, local?: Local): AssignmentStatus {
  if (local?.submittedAt && (a.status === "pending" || a.status === "late")) return "submitted";
  return a.status;
}

const TABS = ["Pending", "Submitted", "Graded", "Late"] as const;
type Tab = (typeof TABS)[number];
const TAB_STATUS: Record<Tab, AssignmentStatus> = { Pending: "pending", Submitted: "submitted", Graded: "graded", Late: "late" };
export const STATUS_CHIP: Record<AssignmentStatus, { tone: ChipTone; label: string }> = {
  pending: { tone: "brand", label: "Pending" },
  submitted: { tone: "violet", label: "Submitted" },
  graded: { tone: "mint", label: "Graded" },
  late: { tone: "danger", label: "Late" },
};

export function AssignmentList({ courseId }: { courseId?: string }) {
  const now = useNow(30_000);
  const [tab, setTab] = useState<Tab>("Pending");
  const [all] = useStored<Record<string, Local>>("asg-index", {});
  const mine = assignments.filter((a) => !courseId || a.courseId === courseId);
  const list = useMemo(
    () => mine.filter((a) => statusOf(a, all[a.id]) === TAB_STATUS[tab]).sort((a, b) => a.dueDay - b.dueDay || a.dueTime.localeCompare(b.dueTime)),
    [mine, tab, all],
  );
  const counts = Object.fromEntries(TABS.map((t) => [t, mine.filter((a) => statusOf(a, all[a.id]) === TAB_STATUS[t]).length])) as Record<Tab, number>;

  return (
    <div>
      <PillTabs tabs={TABS} value={tab} onChange={setTab} label="Assignment status" counts={counts} />
      <AnimatePresence mode="wait">
        <motion.ul key={tab} variants={listVariants} initial="hidden" animate="show" exit={{ opacity: 0 }} className="mt-4 space-y-3">
          {list.map((a) => {
            const due = now ? at(now, a.dueDay, a.dueTime) : 0;
            const soon = now > 0 && due - now < 24 * 3600e3 && due > now;
            const st = statusOf(a, all[a.id]);
            return (
              <motion.li key={a.id} variants={itemVariants}>
                <Link
                  href={`/dashboard/assignments/${a.id}`}
                  className="group flex flex-col gap-3 rounded-card border-[1.5px] border-white bg-white/80 p-4 backdrop-blur transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:flex-row sm:items-center sm:p-5"
                >
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${soon ? "bg-danger/12 text-danger" : "bg-brand-soft text-brand-deep"}`}>
                    <FileIcon width={22} height={22} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold leading-snug">{a.title}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <CourseTag id={a.courseId} tone={courseTone(a.courseId)} />
                      {now > 0 && (
                        <span className={`inline-flex items-center gap-1 font-semibold ${soon ? "text-danger" : "text-muted"}`}>
                          <ClockIcon width={13} height={13} /> {due > now ? `Due ${untilText(due - now)}` : `Was due ${fmtDateTime(due)}`}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
                    <Chip tone={STATUS_CHIP[st].tone}>{STATUS_CHIP[st].label}</Chip>
                    <span className="text-sm font-extrabold tabular-nums">{a.marks !== undefined ? `${a.marks}/${a.maxMarks}` : `${a.maxMarks} marks`}</span>
                  </div>
                  <ArrowRight width={18} height={18} className="hidden shrink-0 text-muted transition-transform group-hover:translate-x-1 sm:block" />
                </Link>
              </motion.li>
            );
          })}
        </motion.ul>
      </AnimatePresence>
      {!list.length && (
        <div className="mt-4">
          <EmptyState
            title={{ Pending: "Nothing pending", Submitted: "Nothing waiting for a grade", Graded: "No grades yet", Late: "Nothing late" }[tab]}
            body={{ Pending: "New assignments from your tutors show up here with a countdown.", Submitted: "Work you have handed in shows here until it is graded.", Graded: "Marks and feedback show here once your tutor grades your work.", Late: "Great, you are on time with everything." }[tab]}
          />
        </div>
      )}
    </div>
  );
}

/* ═════════ S-10 detail ═════════ */
export function AssignmentDetail({ a }: { a: Assignment }) {
  const now = useNow(1000);
  const toast = useToast();
  const [local, setLocal] = useLocalWork(a.id);
  const [, setIndex] = useStored<Record<string, Local>>("asg-index", {});
  const [confirm, setConfirm] = useState(false);
  const [resubmitting, setResubmitting] = useState(false);
  const [err, setErr] = useState<string>();
  const course = courseById(a.courseId)!;

  const due = now ? at(now, a.dueDay, a.dueTime) : 0;
  const past = now > 0 && now > due;
  const submitted = !!local.submittedAt || (a.status !== "pending" && a.status !== "late");
  const locked = past && !a.lateAllowed && !submitted;
  const editing = (!submitted || resubmitting) && !locked;
  const st = statusOf(a, local);

  const saveDraft = () => {
    setLocal({ ...local });
    toast({ tone: "success", text: "Draft saved" });
  };
  const trySubmit = () => {
    if (!local.text.trim() && !local.files.length && !local.link.trim()) return setErr("Add an answer, a file or a link before you submit");
    if (local.link && !/^https?:\/\/\S+\.\S+/.test(local.link)) return setErr("That link should start with https://");
    if (!uploadsDone(local.files)) return setErr("Wait for uploads to finish, or remove the failed one");
    setErr(undefined);
    setConfirm(true);
  };
  const submit = (e: MouseEvent) => {
    const next = { ...local, submittedAt: Date.now(), late: past };
    setLocal(next);
    setIndex((i) => ({ ...i, [a.id]: next }));
    setConfirm(false);
    setResubmitting(false);
    burstConfetti(e.clientX, e.clientY, 36);
    toast({ tone: "success", text: past ? "Submitted. It is marked Late." : "Submitted! Your tutor has been notified." });
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-5">
        <motion.header initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={STATUS_CHIP[st].tone}>{STATUS_CHIP[st].label}</Chip>
            {local.late && <Chip tone="danger">Submitted late</Chip>}
            <CourseTag id={a.courseId} tone={course.tone} />
          </div>
          <h1 className="mt-3 text-[clamp(1.6rem,1.2rem+1.6vw,2.4rem)] font-extrabold leading-tight tracking-tight">{a.title}</h1>
        </motion.header>

        {a.status === "graded" && <GradeCard a={a} onResubmit={() => setResubmitting(true)} resubmitting={resubmitting} />}

        <Panel aria-labelledby="ins">
          <h2 id="ins" className="text-lg font-extrabold">
            Instructions
          </h2>
          <ol className="mt-3 space-y-2">
            {a.instructions.map((s, i) => (
              <li key={i} className="flex gap-3 text-[15px]">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-extrabold text-white">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
          {a.attachments.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {a.attachments.map((f) => (
                <li key={f}>
                  <button onClick={() => toast({ tone: "success", text: `Downloading ${f}` })} className="inline-flex min-h-11 items-center gap-2 rounded-pill border-[1.5px] border-line bg-white px-4 text-sm font-semibold hover:border-ink/30">
                    <FileIcon width={16} height={16} /> {f}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel aria-labelledby="sub">
          <h2 id="sub" className="text-lg font-extrabold">
            {editing ? (resubmitting ? "Resubmit your work" : "Your submission") : "Your submission"}
          </h2>
          {locked ? (
            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-ink/5 p-4">
              <LockIcon width={20} height={20} />
              <p className="text-sm">The deadline has passed and this assignment does not accept late work. Talk to your tutor if something went wrong.</p>
            </div>
          ) : editing ? (
            <div className="mt-4 space-y-4">
              {past && a.lateAllowed && (
                <p className="rounded-2xl bg-danger/10 p-3 text-sm font-semibold text-danger" role="status">
                  The deadline has passed. You can still submit, and it will be marked Late. {a.latePolicy}
                </p>
              )}
              <TextArea label="Answer" rows={6} value={local.text} onChange={(e) => setLocal({ ...local, text: e.target.value })} placeholder="Type your answer, or paste code" />
              <Uploader label="Files" accept={["pdf", "zip", "png", "jpg", "cpp", "py", "java", "mp4"]} maxMb={25} value={local.files} onChange={(files) => setLocal({ ...local, files })} />
              <Field label="Link" optional type="url" inputMode="url" placeholder="https://github.com/…" value={local.link} onChange={(e) => setLocal({ ...local, link: e.target.value })} />
              {err && (
                <p role="alert" className="text-[13px] font-medium text-danger">
                  {err}
                </p>
              )}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button variant="ghost" onClick={saveDraft}>
                  Save draft
                </Button>
                <Button onClick={trySubmit} arrow>
                  Submit
                </Button>
              </div>
            </div>
          ) : (
            <Submitted a={a} local={local} />
          )}
        </Panel>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <section className="relative overflow-hidden rounded-card bg-ink p-5 text-white" aria-label="Deadline">
          <span aria-hidden className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-brand/30 blur-3xl" />
          <p className="relative text-xs font-bold uppercase tracking-wider text-white/55">{past ? "Deadline passed" : "Due in"}</p>
          <p className={`relative mt-1 text-3xl font-extrabold tracking-tight ${past ? "text-danger" : ""}`}>{now ? (past ? untilText(due - now) : untilText(due - now).replace("in ", "")) : "…"}</p>
          <p className="relative mt-1 text-sm text-white/65">{now ? fmtDateTime(due) : " "}</p>
        </section>
        <Panel>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Max marks</dt>
              <dd className="font-extrabold">{a.maxMarks}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Course</dt>
              <dd className="text-right font-semibold">{course.title}</dd>
            </div>
            <div>
              <dt className="text-muted">Late policy</dt>
              <dd className="mt-1 font-semibold">{a.latePolicy}</dd>
            </div>
          </dl>
        </Panel>
      </aside>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Submit this assignment?">
        <p className="text-muted">{a.resubmit && resubmitting ? "Your new version replaces the old one. Your tutor will grade it again." : "You will not be able to change it after you submit, unless your tutor asks for a resubmission."}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            Keep editing
          </Button>
          <Button onClick={submit}>Yes, submit</Button>
        </div>
      </Dialog>
    </div>
  );
}

function Submitted({ a, local }: { a: Assignment; local: Local }) {
  const sub = local.submittedAt
    ? { text: local.text, files: local.files.map((f) => f.name), link: local.link, at: new Date(local.submittedAt).toLocaleString("en-IN") }
    : a.submitted;
  if (!sub) return null;
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-3 space-y-3">
      <p className="inline-flex items-center gap-2 rounded-pill bg-mint/40 px-3 py-1.5 text-sm font-bold">
        <CheckIcon width={15} height={15} strokeWidth={3} /> Handed in · {sub.at}
      </p>
      {sub.text && <p className="whitespace-pre-wrap rounded-2xl bg-white p-4 text-sm">{sub.text}</p>}
      {sub.files.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {sub.files.map((f) => (
            <li key={f} className="inline-flex min-h-10 items-center gap-2 rounded-pill bg-white px-3 text-sm font-semibold">
              <FileIcon width={15} height={15} /> {f}
            </li>
          ))}
        </ul>
      )}
      {sub.link && (
        <a href={sub.link} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-brand-deep underline underline-offset-2">
          {sub.link}
        </a>
      )}
      {a.status !== "graded" && <p className="text-sm text-muted">Waiting for your tutor to grade it. You will get a notification.</p>}
    </motion.div>
  );
}

function GradeCard({ a, onResubmit, resubmitting }: { a: Assignment; onResubmit: () => void; resubmitting: boolean }) {
  const pct = (a.marks ?? 0) / a.maxMarks;
  return (
    <motion.section
      initial={{ opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="relative overflow-hidden rounded-card border-[1.5px] border-success/40 bg-mint/35 p-5 sm:p-6"
      aria-labelledby="grade"
    >
      <div className="flex flex-wrap items-center gap-5">
        <div className="relative h-24 w-24 shrink-0">
          <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90" aria-hidden>
            <circle cx="48" cy="48" r="40" fill="none" strokeWidth="9" className="stroke-white/70" />
            <motion.circle cx="48" cy="48" r="40" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-ink" initial={{ pathLength: 0 }} animate={{ pathLength: pct }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
          </svg>
          <span className="absolute inset-0 grid place-items-center text-center leading-none">
            <span className="text-2xl font-extrabold">{a.marks}</span>
            <span className="absolute bottom-6 text-[11px] font-bold text-ink/60">of {a.maxMarks}</span>
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="grade" className="text-lg font-extrabold">
            Graded
          </h2>
          <p className="mt-1 text-[15px]">{a.feedback}</p>
        </div>
      </div>
      {a.rubric && (
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {a.rubric.map((r) => (
            <li key={r.item} className="rounded-2xl bg-white/70 px-4 py-3">
              <div className="flex justify-between text-sm">
                <span className="font-semibold">{r.item}</span>
                <span className="font-extrabold tabular-nums">
                  {r.got}/{r.of}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-pill bg-ink/10">
                <motion.div className="h-full rounded-pill bg-ink" initial={{ width: 0 }} animate={{ width: `${(r.got / r.of) * 100}%` }} transition={{ delay: 0.4, type: "spring", stiffness: 60, damping: 15 }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {a.resubmit && !resubmitting && (
        <Button variant="dark" className="mt-5" onClick={onResubmit}>
          Resubmit
        </Button>
      )}
    </motion.section>
  );
}
