"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState, type MouseEvent } from "react";
import { assignments, at, courseById, DAY_MS, fmtDateTime, untilText, type Assignment, type AssignmentStatus } from "@/lib/student";
import { useNow, useStored } from "@/lib/use-now";
import { bigWord, Column, Columns, Heading, HomeHero, RISE, stagger } from "../home-kit";
import { CheckIcon, FileIcon } from "../icons";
import { Button, Dialog, EmptyState, Field, TextArea, useToast } from "../kit";
import { burstConfetti } from "../motion";
import { artOf } from "../site/course-tile";
import { Bar, PillTabs } from "./kit";
import { CourseDot, Row } from "./rows";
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
/** The one thing to know about it, in large lettering: the time left, the marks, or where it stands. */
function leadOf(a: Assignment, st: AssignmentStatus, left: number) {
  if (st === "graded") return `${a.marks}/${a.maxMarks}`;
  if (st === "submitted") return "Sent";
  if (st === "late") return "Late";
  return left > 0 ? untilText(left).replace("in ", "") : a.lateAllowed ? "Late" : "Closed";
}

export function AssignmentList({ courseId }: { courseId?: string }) {
  const now = useNow(30_000);
  const [tab, setTab] = useState<Tab>("Pending");
  const [all] = useStored<Record<string, Local>>("asg-index", {});
  const mine = assignments.filter((a) => !courseId || a.courseId === courseId);
  const list = useMemo(() => mine.filter((a) => statusOf(a, all[a.id]) === TAB_STATUS[tab]).sort((a, b) => a.dueDay - b.dueDay || a.dueTime.localeCompare(b.dueTime)), [mine, tab, all]);
  const counts = Object.fromEntries(TABS.map((t) => [t, mine.filter((a) => statusOf(a, all[a.id]) === TAB_STATUS[t]).length])) as Record<Tab, number>;

  return (
    <div>
      <PillTabs tabs={TABS} value={tab} onChange={setTab} label="Assignment status" counts={counts} />
      {!now ? (
        <div className="mt-6 space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-24 rounded-card" />
          ))}
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.ul key={tab} variants={stagger()} initial="hidden" animate="show" exit={{ opacity: 0, transition: { duration: 0.15 } }} className="mt-6">
            {list.map((a) => {
              const due = at(now, a.dueDay, a.dueTime);
              const st = statusOf(a, all[a.id]);
              const soon = st === "pending" && due - now < DAY_MS;
              return (
                <motion.li key={a.id} variants={RISE}>
                  <Row
                    href={`/dashboard/assignments/${a.id}`}
                    courseId={a.courseId}
                    lead={<span className={soon || st === "late" ? "text-danger" : ""}>{leadOf(a, st, due - now)}</span>}
                    title={a.title}
                    meta={
                      <>
                        <CourseDot id={a.courseId} />
                        <span>
                          {due > now ? "Due" : "Was due"} {fmtDateTime(due)}
                        </span>
                        {a.marks === undefined && <span>{a.maxMarks} marks</span>}
                      </>
                    }
                  />
                </motion.li>
              );
            })}
          </motion.ul>
        </AnimatePresence>
      )}
      {now > 0 && !list.length && (
        <div className="mt-6">
          <EmptyState
            title={{ Pending: "Nothing pending", Submitted: "Nothing waiting for a grade", Graded: "No grades yet", Late: "Nothing late" }[tab]}
            body={
              {
                Pending: "New assignments from your tutors show up here with a countdown.",
                Submitted: "Work you have handed in shows here until it is graded.",
                Graded: "Marks and feedback show here once your tutor grades your work.",
                Late: "Great, you are on time with everything.",
              }[tab]
            }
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

  const edit = (patch: Partial<Local>) => {
    setErr(undefined);
    setLocal((l) => ({ ...l, ...patch }));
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
    <>
      <HomeHero
        as="h1"
        eyebrow={<CourseDot id={a.courseId} />}
        title={a.title}
        word={now ? bigWord(leadOf(a, st, due - now)) : ""}
        art={artOf(course)}
        actions={
          a.attachments.length > 0 &&
          a.attachments.map((f) => (
            <Button key={f} variant="ghost" onClick={() => toast({ tone: "success", text: `Downloading ${f}` })}>
              <FileIcon width={18} height={18} /> {f}
            </Button>
          ))
        }
      >
        <span className="block min-h-7">
          {now > 0 && (
            <>
              {past ? "Was due" : "Due"} <b className="font-semibold text-ink">{fmtDateTime(due)}</b> · {a.marks === undefined ? `${a.maxMarks} marks` : `You got ${a.marks} of ${a.maxMarks} marks`}
            </>
          )}
        </span>
        <span className="block text-base">
          {local.late && "Submitted late. "}
          {a.latePolicy}
        </span>
      </HomeHero>

      {a.status === "graded" && <Grade a={a} onResubmit={() => setResubmitting(true)} resubmitting={resubmitting} />}

      <div className="mt-10 grid gap-x-14 gap-y-12 lg:mt-6 lg:grid-cols-2">
        <section aria-labelledby="ins">
          <Heading id="ins">Instructions</Heading>
          <motion.ol variants={stagger()} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.15 }} className="mt-3">
            {a.instructions.map((s, i) => (
              <motion.li key={i} variants={RISE} className="flex gap-5 border-t border-ink/10 py-5">
                <span aria-hidden className="w-7 shrink-0 font-head text-3xl font-extrabold leading-none text-brand">
                  {i + 1}
                </span>
                <span className="text-[17px] leading-snug">{s}</span>
              </motion.li>
            ))}
          </motion.ol>
        </section>

        <section aria-labelledby="sub">
          <Heading id="sub">{resubmitting ? "Resubmit your work" : "Your submission"}</Heading>
          {locked ? (
            <p className="mt-3 border-t border-ink/10 pt-5 text-[17px] leading-snug text-muted">The deadline has passed and this assignment does not accept late work. Talk to your tutor if something went wrong.</p>
          ) : editing ? (
            <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 150, damping: 20, delay: 0.2 }} className="mt-3 space-y-5">
              {past && a.lateAllowed && (
                <p className="text-sm font-semibold text-danger" role="status">
                  The deadline has passed. You can still submit, and it will be marked Late.
                </p>
              )}
              <TextArea label="Answer" rows={7} value={local.text} onChange={(e) => edit({ text: e.target.value })} placeholder="Type your answer, or paste code" />
              <Uploader label="Files" accept={["pdf", "zip", "png", "jpg", "cpp", "py", "java", "mp4"]} maxMb={25} value={local.files} onChange={(files) => edit({ files })} />
              <Field label="Link" optional type="url" inputMode="url" placeholder="https://github.com/…" value={local.link} onChange={(e) => edit({ link: e.target.value })} />
              {err && (
                <p role="alert" className="text-sm font-medium text-danger">
                  {err}
                </p>
              )}
              <div className="flex flex-col-reverse items-center gap-x-6 gap-y-3 sm:flex-row sm:justify-between">
                <p className="text-sm text-muted">Your draft saves as you type</p>
                <Button size="lg" onClick={trySubmit} arrow className="w-full sm:w-auto sm:min-w-44">
                  Submit
                </Button>
              </div>
            </motion.div>
          ) : (
            <Submitted a={a} local={local} />
          )}
        </section>
      </div>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Submit this assignment?">
        <p className="text-muted">
          {a.resubmit && resubmitting ? "Your new version replaces the old one. Your tutor will grade it again." : "You will not be able to change it after you submit, unless your tutor asks for a resubmission."}
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            Keep editing
          </Button>
          <Button onClick={submit}>Yes, submit</Button>
        </div>
      </Dialog>
    </>
  );
}

function Submitted({ a, local }: { a: Assignment; local: Local }) {
  const sub = local.submittedAt ? { text: local.text, files: local.files.map((f) => f.name), link: local.link, at: fmtDateTime(local.submittedAt) } : a.submitted;
  if (!sub) return null;
  return (
    <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 150, damping: 20 }} className="mt-3 border-t border-ink/10 pt-5">
      <p className="flex items-center gap-2 font-semibold text-success">
        <CheckIcon width={18} height={18} strokeWidth={3} /> Handed in · {sub.at}
      </p>
      {sub.text && <p className="mt-4 whitespace-pre-wrap text-[17px] leading-relaxed [overflow-wrap:anywhere]">{sub.text}</p>}
      {sub.files.length > 0 && (
        <ul className="mt-4 space-y-2">
          {sub.files.map((f) => (
            <li key={f} className="flex items-center gap-2 text-[15px] font-semibold [overflow-wrap:anywhere]">
              <FileIcon width={18} height={18} className="shrink-0 text-muted" /> {f}
            </li>
          ))}
        </ul>
      )}
      {sub.link && (
        <a href={sub.link} target="_blank" rel="noopener noreferrer" className="mt-4 block text-[15px] font-semibold text-brand-deep underline underline-offset-2 [overflow-wrap:anywhere]">
          {sub.link}
        </a>
      )}
      {a.status !== "graded" && <p className="mt-5 text-muted">Waiting for your tutor to grade it. You will get a notification.</p>}
    </motion.div>
  );
}

function Grade({ a, onResubmit, resubmitting }: { a: Assignment; onResubmit: () => void; resubmitting: boolean }) {
  return (
    <section aria-labelledby="grade" className="mt-10 lg:mt-6">
      <Heading id="grade">Feedback</Heading>
      <p className="mt-2 max-w-[60ch] text-lg leading-relaxed">{a.feedback}</p>
      {a.resubmit && !resubmitting && (
        <Button className="mt-5" onClick={onResubmit}>
          Resubmit
        </Button>
      )}
      {a.rubric && (
        <div className="mt-8">
          <Columns cols={4}>
            {a.rubric.map((r) => (
              <Column key={r.item}>
                <p className="font-head text-3xl font-extrabold tracking-tight">
                  {r.got}
                  <span className="text-lg text-muted">/{r.of}</span>
                </p>
                <p className="mb-3 mt-1 text-[15px] text-muted">{r.item}</p>
                <Bar value={r.got / r.of} label={r.item} />
              </Column>
            ))}
          </Columns>
        </div>
      )}
    </section>
  );
}
