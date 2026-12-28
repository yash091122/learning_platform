"use client";

/* T-11 Assignments and grading: list by batch, create form, and the 3-pane grading screen. */

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { DAY_MS, fmtDate } from "@/lib/student";
import { FEEDBACK_TEMPLATES, getTBatch, getTStudent, submissions, tutorAssignments, tutorBatches, type TAssignment } from "@/lib/tutor";
import { useNow, useStored } from "@/lib/use-now";
import { ArrowLeft, ArrowRight, CheckIcon, ExternalIcon, FileIcon, PlusIcon } from "../icons";
import { Button, ButtonLink, Checkbox, Dialog, EmptyState, Field, SelectField, TextArea, useToast } from "../kit";
import { burstConfetti } from "../motion";
import { Avatar } from "../ui";
import { Bar, Chip, PageHead, Panel, PillTabs } from "../student/kit";
import { Uploader, type UpFile } from "../student/uploader";
import { gradeOf, useGrades, type Grade } from "./kit";
import { Glass } from "../glass";

type NewAssignment = TAssignment & { createdLocal: true };
function useAssignments() {
  const [local, setLocal] = useStored<NewAssignment[]>("tutor-new-assignments", []);
  return { list: [...local, ...tutorAssignments], add: (a: NewAssignment) => setLocal([a, ...local]) };
}

/* ═════════ list ═════════ */
export function AssignmentsHome() {
  const params = useSearchParams();
  const now = useNow(60_000);
  const [grades] = useGrades();
  const { list, add } = useAssignments();
  const [createFor, setCreateFor] = useState<string | null>(params.get("new"));
  const batches = tutorBatches.filter((b) => b.status === "ongoing" || b.status === "upcoming");
  const [tab, setTab] = useState("All batches");
  const tabs = ["All batches", ...batches.map((b) => b.name)];
  const shown = list.filter((a) => tab === "All batches" || getTBatch(a.batchId)?.name === tab);

  return (
    <>
      <PageHead title="Assignments" note="Set work, grade it, give feedback" action={<Button onClick={() => setCreateFor(batches[0].id)}><PlusIcon width={17} height={17} /> New assignment</Button>} />
      <PillTabs tabs={tabs} value={tab} onChange={setTab} label="Batch" className="mb-5" />
      {shown.length ? (
        <motion.ul layout className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {shown.map((a, i) => {
            const b = getTBatch(a.batchId)!;
            const subs = submissions.filter((s) => s.assignmentId === a.id);
            const graded = subs.filter((s) => gradeOf(s, grades)).length;
            const due = now ? now + a.dueDay * DAY_MS : 0;
            return (
              <motion.li key={a.id} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }}>
                <Link href={`/tutor/assignments/${a.id}`} className="wob relative group block rounded-card p-5 transition-transform hover:-translate-y-1">
                  <Glass most={32} />
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block text-xs font-bold uppercase tracking-wider text-muted">{b.name}</span>
                      <span className="mt-0.5 block text-lg font-extrabold leading-tight">{a.title}</span>
                    </span>
                    {subs.length - graded > 0 ? <Chip tone="brand">{subs.length - graded} to grade</Chip> : subs.length ? <Chip tone="mint">All graded</Chip> : <Chip>No work yet</Chip>}
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                    <span className="rounded-2xl bg-app py-2">
                      <b className="block text-lg">
                        {subs.length}/{b.seatsFilled}
                      </b>
                      submitted
                    </span>
                    <span className="rounded-2xl bg-app py-2">
                      <b className="block text-lg">{graded}</b>
                      graded
                    </span>
                    <span className="rounded-2xl bg-app py-2">
                      <b className={`block text-lg ${a.dueDay < 0 ? "text-muted" : ""}`}>{now ? fmtDate(due) : "…"}</b>
                      {a.dueDay < 0 ? "was due" : "due"}
                    </span>
                  </div>
                  <Bar value={b.seatsFilled ? subs.length / b.seatsFilled : 0} className="mt-3" label="Submitted" />
                </Link>
              </motion.li>
            );
          })}
        </motion.ul>
      ) : (
        <EmptyState title="No assignments yet" body="Set a short task after class so students practise while it is fresh." action={<Button onClick={() => setCreateFor(batches[0].id)}>New assignment</Button>} />
      )}
      <CreateAssignment batchId={createFor} onClose={() => setCreateFor(null)} onCreate={add} />
    </>
  );
}

/* ═════════ create ═════════ */
function CreateAssignment({ batchId, onClose, onCreate }: { batchId: string | null; onClose: () => void; onCreate: (a: NewAssignment) => void }) {
  const toast = useToast();
  const now = useNow(60_000);
  const batches = tutorBatches.filter((b) => b.status === "ongoing" || b.status === "upcoming");
  const [batch, setBatch] = useState(batchId ?? batches[0].id);
  const [v, setV] = useState({ title: "", instructions: "", date: "", time: "23:59", max: "20", late: "penalty" as TAssignment["latePolicy"] });
  const [rubric, setRubric] = useState([{ label: "Correctness", max: 10 }, { label: "Complexity", max: 5 }, { label: "Code clarity", max: 5 }]);
  const [files, setFiles] = useState<UpFile[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const sum = rubric.reduce((a, r) => a + (r.max || 0), 0);
  const today = now ? new Date(now).toISOString().slice(0, 10) : "";
  const set = (p: Partial<typeof v>) => (setV({ ...v, ...p }), setErrors({}));
  const submit = () => {
    const e: Record<string, string> = {};
    if (v.title.trim().length < 5) e.title = "Add a clear title (5 characters or more)";
    if (v.instructions.trim().length < 20) e.instructions = "Explain the task in a little more detail";
    if (!v.date) e.date = "Pick a due date";
    else if (v.date < today) e.date = "Due date is in the past";
    if (!(Number(v.max) > 0)) e.max = "Marks must be more than 0";
    if (rubric.length && sum !== Number(v.max)) e.rubric = `Rubric adds up to ${sum}, but max marks is ${v.max}`;
    if (Object.keys(e).length) return setErrors(e);
    const dueDay = Math.round((new Date(`${v.date}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / DAY_MS);
    onCreate({ id: `ta-${Math.random().toString(36).slice(2, 7)}`, batchId: batch, title: v.title.trim(), instructions: v.instructions.trim(), dueDay, dueTime: v.time, maxMarks: Number(v.max), latePolicy: v.late, rubric, createdLocal: true });
    toast({ tone: "success", text: `Posted. ${getTBatch(batch)?.seatsFilled ?? 0} students notified.` });
    setV({ ...v, title: "", instructions: "", date: "" });
    setFiles([]);
    onClose();
  };
  return (
    <Dialog open={!!batchId} onClose={onClose} title="New assignment" wide>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField label="Batch" options={batches.map((b) => b.name)} value={getTBatch(batch)?.name} onChange={(e) => setBatch(batches.find((b) => b.name === e.target.value)!.id)} className="sm:col-span-2" />
        <Field label="Title" autoFocus className="sm:col-span-2" value={v.title} onChange={(e) => set({ title: e.target.value })} error={errors.title} maxLength={100} />
        <TextArea label="Instructions" rows={4} className="sm:col-span-2" value={v.instructions} onChange={(e) => set({ instructions: e.target.value })} error={errors.instructions} />
        <div className="sm:col-span-2">
          <Uploader label="Attachments (optional)" accept={["pdf", "zip", "py", "cpp", "java", "js", "txt"]} maxMb={20} value={files} onChange={setFiles} />
        </div>
        <Field label="Due date" type="date" min={today} value={v.date} onChange={(e) => set({ date: e.target.value })} error={errors.date} />
        <Field label="Due time (IST)" type="time" value={v.time} onChange={(e) => set({ time: e.target.value })} />
        <Field label="Max marks" type="number" inputMode="numeric" min={1} value={v.max} onChange={(e) => set({ max: e.target.value })} error={errors.max} />
        <SelectField
          label="Late work"
          options={["Not accepted", "Accepted with 20% penalty", "Accepted, no penalty"]}
          value={{ none: "Not accepted", penalty: "Accepted with 20% penalty", allowed: "Accepted, no penalty" }[v.late]}
          onChange={(e) => set({ late: (["none", "penalty", "allowed"] as const)[e.target.selectedIndex] })}
        />
      </div>
      <fieldset className="mt-5">
        <legend className="text-sm font-semibold">Rubric</legend>
        <ul className="mt-2 space-y-2">
          {rubric.map((r, i) => (
            <li key={i} className="flex gap-2">
              <label className="min-w-0 flex-1">
                <span className="sr-only">Criterion {i + 1}</span>
                <input value={r.label} onChange={(e) => setRubric(rubric.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className="h-12 w-full rounded-2xl border-[1.5px] border-line bg-white px-4 outline-none focus:border-brand" />
              </label>
              <label className="w-24">
                <span className="sr-only">Marks for criterion {i + 1}</span>
                <input type="number" min={0} value={r.max} onChange={(e) => setRubric(rubric.map((x, j) => (j === i ? { ...x, max: Number(e.target.value) } : x)))} className="h-12 w-full rounded-2xl border-[1.5px] border-line bg-white px-4 outline-none focus:border-brand" />
              </label>
              <button onClick={() => setRubric(rubric.filter((_, j) => j !== i))} aria-label={`Remove criterion ${i + 1}`} className="h-12 w-12 shrink-0 rounded-full text-muted hover:bg-danger/10 hover:text-danger">
                ✕
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex items-center justify-between">
          <button onClick={() => setRubric([...rubric, { label: "", max: 0 }])} className="min-h-11 rounded-pill px-3 text-sm font-bold text-brand-deep hover:bg-brand-soft">
            + Add criterion
          </button>
          <span className={`text-sm font-bold ${sum === Number(v.max) ? "text-success" : "text-danger"}`}>
            Total {sum}/{v.max}
          </span>
        </div>
        {errors.rubric && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {errors.rubric}
          </p>
        )}
      </fieldset>
      <Button className="mt-5 w-full" onClick={submit}>
        Post assignment
      </Button>
    </Dialog>
  );
}

/* ═════════ grading screen ═════════ */
export function GradingScreen({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const { list } = useAssignments();
  const a = list.find((x) => x.id === id);
  const [grades, setGrades] = useGrades();
  const subs = submissions.filter((s) => s.assignmentId === id).sort((x, y) => Number(!!gradeOf(x, grades)) - Number(!!gradeOf(y, grades)));
  const [sel, setSel] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [bulk, setBulk] = useState(false);
  if (!a) return <EmptyState title="Assignment not found" body="It may have been removed." action={<ButtonLink href="/tutor/assignments">All assignments</ButtonLink>} />;
  const b = getTBatch(a.batchId)!;
  const current = subs.find((s) => s.id === sel) ?? subs[0];
  const pending = subs.filter((s) => !gradeOf(s, grades));

  const publish = (subId: string, g: Grade) => {
    setGrades({ ...grades, [subId]: g });
    const next = subs.find((s) => s.id !== subId && !gradeOf(s, grades));
    if (next) setSel(next.id);
    else setMobileView(false);
    toast({ tone: "success", text: g.status === "returned" ? "Returned for resubmission. Student notified." : "Grade published. Student notified." });
  };

  return (
    <>
      <PageHead title="" back={{ href: "/tutor/assignments", label: "Assignments" }} />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-muted">{b.name}</p>
          <h1 className="text-[clamp(1.5rem,1.2rem+1vw,2.2rem)] font-extrabold leading-tight tracking-tight">{a.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={pending.length ? "brand" : "mint"}>{pending.length ? `${pending.length} to grade` : "All graded"}</Chip>
          {picked.length > 0 && (
            <Button variant="dark" onClick={() => setBulk(true)}>
              Bulk feedback ({picked.length})
            </Button>
          )}
        </div>
      </div>

      {!subs.length ? (
        <EmptyState title="No submissions yet" body="Students' work shows up here as they submit." action={<Button variant="ghost" onClick={() => router.push(`/tutor/batches/${b.id}`)}>Open batch</Button>} />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)_320px] lg:items-start">
          {/* left: submissions, pending first */}
          <div className={`wob relative ${mobileView ? "hidden" : ""} lg:block`}>
            <Glass most={32} />
            <nav aria-label="Submissions" className="rounded-card p-2 lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto">
              <ul className="space-y-1">
                {subs.map((s) => {
                  const st = getTStudent(s.studentId)!;
                  const g = gradeOf(s, grades);
                  const on = current?.id === s.id;
                  return (
                    <li key={s.id} className="flex items-center gap-1">
                      <span className="pl-1">
                        <Checkbox label={<span className="sr-only">Select {st.name}</span>} checked={picked.includes(s.id)} onChange={(c) => setPicked(c ? [...picked, s.id] : picked.filter((x) => x !== s.id))} />
                      </span>
                      <button
                        onClick={() => (setSel(s.id), setMobileView(true))}
                        aria-current={on ? "true" : undefined}
                        className={`relative flex min-h-14 min-w-0 flex-1 items-center gap-2 rounded-2xl px-2 text-left text-sm ${on ? "text-white" : "hover:bg-app"}`}
                      >
                        {on && <motion.span layoutId="sub-sel" className="absolute inset-0 rounded-2xl bg-ink" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                        <span className="relative">
                          <Avatar seed={st.seed} size={30} ring={false} />
                        </span>
                        <span className="relative min-w-0 flex-1">
                          <span className="block truncate font-bold">{st.name}</span>
                          <span className={`block text-xs ${on ? "text-white/60" : "text-muted"}`}>
                            {s.ago}
                            {s.late && " · late"}
                          </span>
                        </span>
                        <span className="relative text-xs font-extrabold">{g ? (g.status === "returned" ? "↩" : `${g.marks}/${a.maxMarks}`) : <span className="h-2 w-2 rounded-full bg-brand inline-block" aria-label="Not graded" />}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          {current && (
            <>
              {/* middle: the work */}
              <AnimatePresence mode="wait">
                <motion.section key={current.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`${mobileView ? "" : "hidden"} min-w-0 lg:block`} aria-label="Submission">
                  <Panel>
                    <button onClick={() => setMobileView(false)} className="mb-3 inline-flex min-h-11 items-center gap-1.5 rounded-pill px-2 text-sm font-bold lg:hidden">
                      <ArrowLeft width={15} height={15} /> All submissions
                    </button>
                    <div className="flex items-center gap-3">
                      <Avatar seed={getTStudent(current.studentId)!.seed} size={44} ring={false} />
                      <div className="min-w-0 flex-1">
                        <p className="font-extrabold">{getTStudent(current.studentId)!.name}</p>
                        <p className="text-sm text-muted">
                          Submitted {current.ago} {current.late && <Chip tone="danger">Late</Chip>}
                        </p>
                      </div>
                    </div>
                    <p className="mt-4 whitespace-pre-line rounded-2xl bg-white p-4 leading-relaxed">{current.text}</p>
                    <ul className="mt-3 space-y-2">
                      {current.files.map((f) => (
                        <li key={f} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-sm">
                          <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-soft text-violet-deep">
                            <FileIcon width={16} height={16} />
                          </span>
                          <span className="min-w-0 flex-1 truncate font-semibold">{f}</span>
                          <span className="text-xs text-muted">Preview</span>
                        </li>
                      ))}
                      {current.link && (
                        <li>
                          <a href={current.link} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center gap-2 rounded-2xl bg-white p-3 text-sm font-semibold text-violet-deep">
                            <ExternalIcon width={15} height={15} /> {current.link}
                          </a>
                        </li>
                      )}
                    </ul>
                  </Panel>
                </motion.section>
              </AnimatePresence>

              {/* right: marks */}
              <div className={`${mobileView ? "" : "hidden"} lg:sticky lg:top-6 lg:block`}>
                <MarksPanel key={current.id} a={a} late={current.late} existing={gradeOf(current, grades)} onPublish={(g) => publish(current.id, g)} onNext={() => {
                  const i = subs.findIndex((s) => s.id === current.id);
                  setSel(subs[(i + 1) % subs.length].id);
                }} />
              </div>
            </>
          )}
        </div>
      )}

      <BulkFeedback
        open={bulk}
        count={picked.length}
        max={a.maxMarks}
        needsMarks={picked.some((pid) => !gradeOf(subs.find((s) => s.id === pid)!, grades))}
        onClose={() => setBulk(false)}
        onApply={(feedback, marks) => {
          const next = { ...grades };
          picked.forEach((pid) => (next[pid] = { marks: marks ?? gradeOf(subs.find((s) => s.id === pid)!, grades)?.marks ?? 0, feedback, rubric: [], status: "graded" }));
          setGrades(next);
          toast({ tone: "success", text: `Feedback sent to ${picked.length} students` });
          setPicked([]);
          setBulk(false);
        }}
      />
    </>
  );
}

function MarksPanel({ a, late, existing, onPublish, onNext }: { a: TAssignment; late: boolean; existing?: Grade; onPublish: (g: Grade) => void; onNext: () => void }) {
  const [scores, setScores] = useState<number[]>(existing?.rubric.length ? existing.rubric : a.rubric.map(() => 0));
  const [total, setTotal] = useState(existing?.marks ?? 0);
  const [feedback, setFeedback] = useState(existing?.feedback ?? "");
  const [err, setErr] = useState("");
  const useRubric = a.rubric.length > 0;
  const raw = useRubric ? scores.reduce((s, x) => s + x, 0) : total;
  const penalty = late && a.latePolicy === "penalty" ? Math.round(raw * 0.2) : 0;
  const marks = Math.max(0, raw - penalty);
  const go = (status: Grade["status"], e?: { clientX: number; clientY: number }) => {
    if (status === "graded" && feedback.trim().length < 3) return setErr("Add a line of feedback");
    if (status === "returned" && feedback.trim().length < 3) return setErr("Tell the student what to fix");
    if (status === "graded" && e && marks >= a.maxMarks * 0.9) burstConfetti(e.clientX, e.clientY, 18);
    onPublish({ marks, feedback: feedback.trim(), rubric: scores, status });
  };
  return (
    <Panel aria-label="Marks and feedback">
      {existing && (
        <p className="mb-3 flex items-center gap-1.5 rounded-2xl bg-mint/30 px-3 py-2 text-sm font-semibold">
          <CheckIcon width={14} height={14} /> {existing.status === "returned" ? "Returned for resubmission" : "Published"}. You can update it.
        </p>
      )}
      {useRubric ? (
        <ul className="space-y-3">
          {a.rubric.map((r, i) => (
            <li key={r.label}>
              <label className="flex items-center justify-between text-sm font-semibold">
                {r.label}
                <span className="tabular-nums text-muted">
                  {scores[i]}/{r.max}
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={r.max}
                value={scores[i]}
                onChange={(e) => setScores(scores.map((x, j) => (j === i ? Number(e.target.value) : x)))}
                aria-label={`${r.label} marks`}
                className="mt-1 w-full accent-[var(--color-brand-deep)]"
              />
            </li>
          ))}
        </ul>
      ) : (
        <Field label="Marks" type="number" min={0} max={a.maxMarks} value={total} onChange={(e) => setTotal(Math.min(a.maxMarks, Number(e.target.value)))} />
      )}
      <div className="mt-4 flex items-end justify-between rounded-2xl bg-press p-4 text-white">
        <span className="text-sm text-white/70">
          Total
          {penalty > 0 && <span className="block text-xs text-warning">−{penalty} late penalty</span>}
        </span>
        <motion.span key={marks} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="text-3xl font-extrabold tabular-nums">
          {marks}
          <span className="text-base text-white/50">/{a.maxMarks}</span>
        </motion.span>
      </div>
      <TextArea label="Feedback" rows={4} className="mt-4" value={feedback} onChange={(e) => (setFeedback(e.target.value), setErr(""))} error={err} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {FEEDBACK_TEMPLATES.map((t) => (
          <button key={t} onClick={() => (setFeedback((f) => (f ? `${f} ${t}` : t)), setErr(""))} className="min-h-9 rounded-pill bg-violet-soft px-3 text-xs font-semibold text-violet-deep hover:bg-violet/20">
            {t}
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-2">
        <Button className="w-full" onClick={(e) => go("graded", e)}>
          {existing ? "Update grade" : "Publish grade"}
        </Button>
        <div className="flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => go("returned")}>
            Return
          </Button>
          <Button variant="ghost" className="flex-1" onClick={onNext}>
            Next <ArrowRight width={15} height={15} />
          </Button>
        </div>
      </div>
    </Panel>
  );
}

function BulkFeedback({ open, count, max, needsMarks, onClose, onApply }: { open: boolean; count: number; max: number; needsMarks: boolean; onClose: () => void; onApply: (feedback: string, marks?: number) => void }) {
  const [text, setText] = useState("");
  const [marks, setMarks] = useState("");
  const [err, setErr] = useState("");
  return (
    <Dialog open={open} onClose={onClose} title={`Feedback for ${count} students`}>
      <TextArea label="Feedback" rows={4} autoFocus value={text} onChange={(e) => (setText(e.target.value), setErr(""))} error={err} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {FEEDBACK_TEMPLATES.slice(0, 3).map((t) => (
          <button key={t} onClick={() => setText(t)} className="min-h-9 rounded-pill bg-violet-soft px-3 text-xs font-semibold text-violet-deep">
            {t}
          </button>
        ))}
      </div>
      <Field
        label="Same marks for all"
        optional={!needsMarks}
        type="number"
        min={0}
        max={max}
        className="mt-4"
        value={marks}
        onChange={(e) => (setMarks(e.target.value), setErr(""))}
        hint={needsMarks ? "Needed because some of this work is not graded yet" : "Leave empty to keep each student's marks"}
      />
      <Button
        className="mt-4 w-full"
        onClick={() => {
          if (text.trim().length < 3) return setErr("Write the feedback first");
          if (needsMarks && marks === "") return setErr("Add marks: some of this work is not graded yet");
          onApply(text.trim(), marks === "" ? undefined : Math.min(max, Number(marks)));
          setText("");
          setMarks("");
        }}
      >
        Send to {count}
      </Button>
    </Dialog>
  );
}
