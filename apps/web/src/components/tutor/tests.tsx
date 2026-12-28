"use client";

/* T-12 Test builder, plus the tutor's test list and results page. */

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState, type ChangeEvent, type MouseEvent } from "react";
import { download } from "@/lib/checkout";
import { DSA, QUANT, type Question } from "@/lib/student";
import { getTBatch, studentsOf, tutorBatches, tutorTests, type TTest } from "@/lib/tutor";
import { useNow, useStored } from "@/lib/use-now";
import { BrainIcon, CheckIcon, CloseIcon, EyeIcon, FileIcon, PlusIcon, SparkIcon } from "../icons";
import { Button, ButtonLink, Checkbox, Dialog, EmptyState, Field, SelectField, TextArea, useToast } from "../kit";
import { burstConfetti, Counter } from "../motion";
import { Segmented, Toggle } from "../ui";
import { Bar, Chip, PageHead, Panel, PillTabs, type ChipTone } from "../student/kit";
import { Ring } from "../student/progress";
import { Glass } from "../glass";

type Q = Question & { difficulty: "Easy" | "Medium" | "Hard" };
type Settings = { title: string; batchId: string; duration: string; negative: string; shuffleQ: boolean; shuffleO: boolean; opens: string; closes: string; attempts: string; results: "Right after submitting" | "After the window closes" | "Never" };
type SavedTest = TTest & { local: true; settings: Settings; qs: Q[] };
const rid = () => Math.random().toString(36).slice(2, 8);
const useSavedTests = () => useStored<SavedTest[]>("tutor-new-tests", []);
const STATUS: Record<TTest["status"], [ChipTone, string]> = { draft: ["muted", "Draft"], scheduled: ["violet", "Scheduled"], live: ["mint", "Live"], finished: ["ink", "Finished"] };

/* ═════════ list ═════════ */
export function TutorTests() {
  const [saved] = useSavedTests();
  const all: TTest[] = [...saved, ...tutorTests];
  const [tab, setTab] = useState<"All" | "Live" | "Scheduled" | "Finished">("All");
  const shown = all.filter((t) => tab === "All" || t.status === tab.toLowerCase());
  return (
    <>
      <PageHead title="Tests" note="Quick checks and full mocks" action={<ButtonLink href="/tutor/tests/new">New test</ButtonLink>} />
      <PillTabs tabs={["All", "Live", "Scheduled", "Finished"] as const} value={tab} onChange={setTab} label="Test status" className="mb-5" />
      {shown.length ? (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((t, i) => {
            const [tone, label] = STATUS[t.status];
            return (
              <motion.li key={t.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Link href={`/tutor/tests/${t.id}`} className="wob relative block h-full rounded-card p-5 transition-transform hover:-translate-y-1">
                  <Glass most={32} />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted">{getTBatch(t.batchId)?.name}</span>
                    <Chip tone={tone}>{label}</Chip>
                  </div>
                  <p className="mt-1 text-lg font-extrabold leading-tight">{t.title}</p>
                  <p className="mt-3 text-sm text-muted">
                    {t.questions} questions · {t.attempts} attempts {t.attempts > 0 && <>· average {Math.round(t.avg * 100)}%</>}
                  </p>
                  {t.attempts > 0 && <Bar value={t.avg} tone={t.avg >= 0.6 ? "mint" : "brand"} className="mt-3" label="Average score" />}
                </Link>
              </motion.li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="No tests here" body="Build a short test to check what stuck from this week's classes." action={<ButtonLink href="/tutor/tests/new">New test</ButtonLink>} />
      )}
    </>
  );
}

/* ═════════ builder ═════════ */
const blankQ = (kind: Q["kind"]): Q =>
  kind === "numeric"
    ? { id: rid(), kind, text: "", answer: Number.NaN, marks: 2, topic: "", explain: "", difficulty: "Medium" }
    : kind === "multi"
      ? { id: rid(), kind, text: "", options: ["", "", "", ""], answer: [], marks: 2, topic: "", explain: "", difficulty: "Medium" }
      : { id: rid(), kind, text: "", options: ["", "", "", ""], answer: -1, marks: 2, topic: "", explain: "", difficulty: "Medium" };

/* What is wrong with a question, if anything */
function problem(q: Q): string | null {
  if (q.text.trim().length < 5) return "Write the question";
  if (q.kind !== "numeric" && q.options.filter((o) => o.trim()).length < 2) return "Add at least 2 options";
  if (q.kind === "single" && (q.answer < 0 || !q.options[q.answer]?.trim())) return "Mark the correct answer";
  if (q.kind === "multi" && !q.answer.length) return "Mark at least one correct answer";
  if (q.kind === "numeric" && Number.isNaN(q.answer)) return "Enter the correct number";
  if (!(q.marks > 0)) return "Marks must be more than 0";
  return null;
}

export function TestBuilder() {
  const params = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const now = useNow(60_000);
  const [saved, setSaved] = useSavedTests();
  const batches = tutorBatches.filter((b) => b.status === "ongoing" || b.status === "upcoming");
  const [s, setS] = useState<Settings>({ title: "", batchId: params.get("batch") ?? batches[0].id, duration: "20", negative: "0", shuffleQ: true, shuffleO: true, opens: "", closes: "", attempts: "1", results: "After the window closes" });
  const [qs, setQs] = useState<Q[]>([blankQ("single")]);
  const [bank, setBank] = useState(false);
  const [ai, setAi] = useState(false);
  const [preview, setPreview] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const total = qs.reduce((a, q) => a + (q.marks || 0), 0);
  const problems = qs.map(problem);
  const settingErr = {
    title: s.title.trim().length < 5 ? "Add a title (5 characters or more)" : "",
    opens: !s.opens ? "Pick when it opens" : "",
    closes: !s.closes ? "Pick when it closes" : s.opens && s.closes <= s.opens ? "Must be after it opens" : "",
    duration: !(Number(s.duration) >= 5) ? "At least 5 minutes" : "",
  };
  const valid = !problems.some(Boolean) && !Object.values(settingErr).some(Boolean) && qs.length > 0;
  const setQ = (id: string, q: Q) => setQs(qs.map((x) => (x.id === id ? q : x)));
  const minDT = now ? new Date(now - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : "";

  const publish = (e: MouseEvent) => {
    setShowErrors(true);
    if (!valid) return toast({ tone: "error", text: `${problems.filter(Boolean).length + Object.values(settingErr).filter(Boolean).length} things to fix before publishing` });
    const t: SavedTest = { id: `tt-${rid()}`, batchId: s.batchId, title: s.title.trim(), status: "scheduled", questions: qs.length, avg: 0, attempts: 0, topics: [], local: true, settings: s, qs };
    setSaved([t, ...saved]);
    burstConfetti(e.clientX, e.clientY, 30);
    toast({ tone: "success", text: `Published. ${getTBatch(s.batchId)?.seatsFilled ?? 0} students notified.` });
    router.push("/tutor/tests");
  };

  const importCsv = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const rows = (await f.text()).split(/\r?\n/).slice(1).filter((r) => r.trim());
    const added: Q[] = [];
    let bad = 0;
    for (const r of rows) {
      const [kind, text, opts, ans, marks, topic] = r.split(",").map((x) => x.trim().replace(/^"|"$/g, ""));
      const options = (opts ?? "").split("|").filter(Boolean);
      const m = Number(marks) || 2;
      if (kind === "numeric" && text) added.push({ id: rid(), kind, text, answer: Number(ans), marks: m, topic: topic ?? "", explain: "", difficulty: "Medium" });
      else if (kind === "single" && text) added.push({ id: rid(), kind, text, options, answer: Number(ans) - 1, marks: m, topic: topic ?? "", explain: "", difficulty: "Medium" });
      else if (kind === "multi" && text) added.push({ id: rid(), kind, text, options, answer: (ans ?? "").split("|").map((x) => Number(x) - 1), marks: m, topic: topic ?? "", explain: "", difficulty: "Medium" });
      else bad++;
    }
    setQs([...qs.filter((q) => q.text.trim()), ...added]);
    toast({ tone: added.length ? "success" : "error", text: `${added.length} questions imported${bad ? `, ${bad} rows skipped` : ""}` });
  };

  return (
    <>
      <PageHead title="New test" note="Build, preview, publish" back={{ href: "/tutor/tests", label: "Tests" }} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-4">
          <Panel className="space-y-4" aria-label="Settings">
            <h2 className="text-lg font-extrabold">Settings</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Title" autoFocus className="sm:col-span-2" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} error={showErrors ? settingErr.title : undefined} />
              <SelectField label="Batch" options={batches.map((b) => b.name)} value={getTBatch(s.batchId)?.name} onChange={(e) => setS({ ...s, batchId: batches.find((b) => b.name === e.target.value)!.id })} />
              <Field label="Duration (minutes)" type="number" min={5} value={s.duration} onChange={(e) => setS({ ...s, duration: e.target.value })} error={showErrors ? settingErr.duration : undefined} />
              <Field label="Opens" type="datetime-local" min={minDT} value={s.opens} onChange={(e) => setS({ ...s, opens: e.target.value })} error={showErrors ? settingErr.opens : undefined} />
              <Field label="Closes" type="datetime-local" min={s.opens || minDT} value={s.closes} onChange={(e) => setS({ ...s, closes: e.target.value })} error={showErrors ? settingErr.closes : undefined} />
              <SelectField label="Negative marking (per wrong answer)" options={["0", "0.25", "0.5", "1"]} value={s.negative} onChange={(e) => setS({ ...s, negative: e.target.value })} />
              <SelectField label="Attempts allowed" options={["1", "2", "3"]} value={s.attempts} onChange={(e) => setS({ ...s, attempts: e.target.value })} />
              <SelectField label="Show results" className="sm:col-span-2" options={["Right after submitting", "After the window closes", "Never"]} value={s.results} onChange={(e) => setS({ ...s, results: e.target.value as Settings["results"] })} />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(
                [
                  ["shuffleQ", "Shuffle questions"],
                  ["shuffleO", "Shuffle options"],
                ] as const
              ).map(([k, l]) => (
                <div key={k} className="flex items-center justify-between rounded-2xl bg-white px-4 py-2.5">
                  <span className="text-sm font-semibold">{l}</span>
                  <Toggle on={s[k]} label={l} onChange={() => setS({ ...s, [k]: !s[k] })} />
                </div>
              ))}
            </div>
          </Panel>

          <div className="flex flex-wrap gap-2">
            {(["single", "multi", "numeric"] as const).map((k) => (
              <Button key={k} variant="ghost" onClick={() => setQs([...qs, blankQ(k)])}>
                <PlusIcon width={15} height={15} /> {k === "single" ? "Single choice" : k === "multi" ? "Multiple choice" : "Numeric"}
              </Button>
            ))}
            <Button variant="ghost" onClick={() => setBank(true)}>
              <FileIcon width={15} height={15} /> Question bank
            </Button>
            <Button variant="dark" onClick={() => setAi(true)}>
              <SparkIcon width={15} height={15} /> Generate with AI
            </Button>
            <label className="inline-flex min-h-12 cursor-pointer items-center rounded-pill px-4 text-sm font-bold hover:bg-white/70 focus-within:ring-4 focus-within:ring-brand-soft">
              Import CSV
              <input type="file" accept=".csv,text/csv" className="sr-only" onChange={importCsv} />
            </label>
            <button onClick={() => download("questions-template.csv", "type,question,options (a|b|c),answer (1-based; multi: 1|3),marks,topic\nsingle,What is 2+2?,3|4|5,2,2,Basics\nnumeric,What is 35²?,,1225,2,Speed maths\n", "text/csv")} className="min-h-12 rounded-pill px-3 text-sm font-semibold text-muted underline underline-offset-2">
              CSV template
            </button>
          </div>

          <QuestionList qs={qs} problems={showErrors ? problems : qs.map(() => null)} onChange={setQ} onRemove={(id) => setQs(qs.filter((q) => q.id !== id))} />
          {!qs.length && <EmptyState title="No questions yet" body="Add one above, pick from your bank, or let AI draft a few for you to review." />}
        </div>

        <Panel className="space-y-3 lg:sticky lg:top-6" aria-label="Summary">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Summary</p>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-2xl bg-white py-3">
              <motion.p key={qs.length} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="text-2xl font-extrabold">
                {qs.length}
              </motion.p>
              <p className="text-xs text-muted">questions</p>
            </div>
            <div className="rounded-2xl bg-white py-3">
              <motion.p key={total} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="text-2xl font-extrabold">
                {total}
              </motion.p>
              <p className="text-xs text-muted">total marks</p>
            </div>
          </div>
          <ul className="space-y-1 text-sm">
            {[
              ["Every question has a correct answer", !problems.some(Boolean) && qs.length > 0],
              ["Title and duration set", !settingErr.title && !settingErr.duration],
              ["Open and close window set", !settingErr.opens && !settingErr.closes],
            ].map(([l, ok]) => (
              <li key={String(l)} className="flex items-center gap-2">
                <span className={`grid h-5 w-5 place-items-center rounded-full ${ok ? "bg-success text-white" : "bg-ink/10"}`}>{ok && <CheckIcon width={11} height={11} strokeWidth={3} />}</span>
                <span className={ok ? "text-muted" : "font-semibold"}>{l}</span>
              </li>
            ))}
          </ul>
          <Button variant="ghost" className="w-full" onClick={() => setPreview(true)} disabled={!qs.length}>
            <EyeIcon width={16} height={16} /> Preview as student
          </Button>
          <Button className="w-full" onClick={publish}>
            Publish test
          </Button>
        </Panel>
      </div>

      <BankDialog open={bank} onClose={() => setBank(false)} onAdd={(add) => (setQs([...qs.filter((q) => q.text.trim()), ...add]), setBank(false))} />
      <AiDialog open={ai} onClose={() => setAi(false)} onAdd={(add) => (setQs([...qs.filter((q) => q.text.trim()), ...add]), setAi(false))} />
      <StudentPreview open={preview} onClose={() => setPreview(false)} title={s.title} qs={qs} minutes={s.duration} />
    </>
  );
}

function QuestionList({ qs, problems, onChange, onRemove }: { qs: Q[]; problems: (string | null)[]; onChange: (id: string, q: Q) => void; onRemove: (id: string) => void }) {
  return (
    <ol className="space-y-3">
      <AnimatePresence initial={false}>
        {qs.map((q, i) => (
          <motion.li key={q.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }}>
            <QuestionEditor q={q} n={i + 1} problem={problems[i]} onChange={(x) => onChange(q.id, x)} onRemove={() => onRemove(q.id)} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}

function QuestionEditor({ q, n, problem: err, onChange, onRemove }: { q: Q; n: number; problem: string | null; onChange: (q: Q) => void; onRemove: () => void }) {
  const kindLabel = { single: "Single choice", multi: "Multiple choice", numeric: "Numeric" }[q.kind];
  const toggleAnswer = (i: number) => {
    if (q.kind === "single") onChange({ ...q, answer: i });
    if (q.kind === "multi") onChange({ ...q, answer: q.answer.includes(i) ? q.answer.filter((x) => x !== i) : [...q.answer, i].sort() });
  };
  return (
    <section className={`wob relative rounded-card p-4 sm:p-5 ${err ? "[--rim:var(--color-danger)]" : ""}`} aria-label={`Question ${n}`}>
      <Glass most={32} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-ink text-sm font-extrabold text-white">{n}</span>
        <Chip tone="violet">{kindLabel}</Chip>
        {err && (
          <span role="alert" className="text-sm font-semibold text-danger">
            {err}
          </span>
        )}
        <button onClick={onRemove} aria-label={`Delete question ${n}`} className="ml-auto grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger">
          <CloseIcon width={15} height={15} />
        </button>
      </div>
      <TextArea label="Question" rows={2} value={q.text} onChange={(e) => onChange({ ...q, text: e.target.value })} />
      {q.kind !== "numeric" ? (
        <fieldset className="mt-3">
          <legend className="mb-2 text-sm font-semibold">Options · tap the circle to mark {q.kind === "multi" ? "every correct one" : "the correct one"}</legend>
          <ul className="space-y-2">
            {q.options.map((o, i) => {
              const right = q.kind === "single" ? q.answer === i : q.answer.includes(i);
              return (
                <li key={i} className="flex items-center gap-2">
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={() => toggleAnswer(i)}
                    aria-pressed={right}
                    aria-label={`Mark option ${i + 1} as correct`}
                    className={`grid h-11 w-11 shrink-0 place-items-center ${q.kind === "single" ? "rounded-full" : "rounded-xl"} border-[1.5px] ${right ? "border-success bg-success text-white" : "border-line bg-white"}`}
                  >
                    {right && <CheckIcon width={15} height={15} strokeWidth={3} />}
                  </motion.button>
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">Option {i + 1}</span>
                    <input value={o} onChange={(e) => onChange({ ...q, options: q.options.map((x, j) => (j === i ? e.target.value : x)) } as Q)} placeholder={`Option ${i + 1}`} className="h-11 w-full rounded-xl border-[1.5px] border-line bg-white px-3 text-sm outline-none focus:border-brand" />
                  </label>
                  {q.options.length > 2 && (
                    <button
                      onClick={() => {
                        const options = q.options.filter((_, j) => j !== i);
                        if (q.kind === "single") onChange({ ...q, options, answer: q.answer === i ? -1 : q.answer > i ? q.answer - 1 : q.answer });
                        else onChange({ ...q, options, answer: q.answer.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)) } as Q);
                      }}
                      aria-label={`Remove option ${i + 1}`}
                      className="grid h-11 w-9 place-items-center text-muted hover:text-danger"
                    >
                      <CloseIcon width={13} height={13} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {q.options.length < 6 && (
            <button onClick={() => onChange({ ...q, options: [...q.options, ""] } as Q)} className="mt-2 min-h-11 rounded-pill px-3 text-sm font-bold text-brand-deep hover:bg-brand-soft">
              + Option
            </button>
          )}
        </fieldset>
      ) : (
        <Field label="Correct answer" type="number" className="mt-3" value={Number.isNaN(q.answer) ? "" : q.answer} onChange={(e) => onChange({ ...q, answer: e.target.value === "" ? Number.NaN : Number(e.target.value) })} />
      )}
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="Marks" type="number" min={1} value={q.marks} onChange={(e) => onChange({ ...q, marks: Number(e.target.value) })} />
        <Field label="Topic" value={q.topic} onChange={(e) => onChange({ ...q, topic: e.target.value })} placeholder="e.g. Trees" />
        <div className="col-span-2 sm:col-span-1">
          <p className="mb-1.5 text-sm font-semibold">Difficulty</p>
          <Segmented label="Difficulty" options={["Easy", "Medium", "Hard"] as const} value={q.difficulty} onChange={(difficulty) => onChange({ ...q, difficulty })} />
        </div>
      </div>
      <TextArea label="Explanation (shown with results)" rows={2} className="mt-3" value={q.explain} onChange={(e) => onChange({ ...q, explain: e.target.value })} />
    </section>
  );
}

function BankDialog({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (q: Q[]) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const bank = [...DSA, ...QUANT];
  return (
    <Dialog open={open} onClose={onClose} title="Your question bank" wide>
      <ul className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
        {bank.map((q) => (
          <li key={q.id} className="rounded-2xl bg-app p-3">
            <Checkbox
              checked={picked.includes(q.id)}
              onChange={(c) => setPicked(c ? [...picked, q.id] : picked.filter((x) => x !== q.id))}
              label={
                <span>
                  <span className="mr-2 inline-flex">
                    <Chip>{q.topic}</Chip>
                  </span>
                  {q.text}
                </span>
              }
            />
          </li>
        ))}
      </ul>
      <Button className="mt-4 w-full" disabled={!picked.length} onClick={() => (onAdd(bank.filter((q) => picked.includes(q.id)).map((q) => ({ ...q, id: rid(), difficulty: "Medium" }) as Q)), setPicked([]))}>
        Add {picked.length || ""} {picked.length === 1 ? "question" : "questions"}
      </Button>
    </Dialog>
  );
}

/* AI quiz generator. In production this calls the API (Claude, server-side, with per-tutor limits).
   Here it drafts from sample questions so the review step can be tried. Nothing is added without review. */
function AiDialog({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (q: Q[]) => void }) {
  const [topic, setTopic] = useState("Trees");
  const [count, setCount] = useState("4");
  const [level, setLevel] = useState<Q["difficulty"]>("Medium");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Q[] | null>(null);
  const [keep, setKeep] = useState<string[]>([]);
  const generate = () => {
    setBusy(true);
    setTimeout(() => {
      const pool = [...DSA, ...QUANT].sort((a, b) => Number(b.topic.toLowerCase().includes(topic.toLowerCase())) - Number(a.topic.toLowerCase().includes(topic.toLowerCase())));
      const out = pool.slice(0, Number(count)).map((q) => ({ ...q, id: rid(), difficulty: level }) as Q);
      setDraft(out);
      setKeep(out.map((q) => q.id));
      setBusy(false);
    }, 1400);
  };
  const close = () => {
    setDraft(null);
    onClose();
  };
  return (
    <Dialog open={open} onClose={close} title="Draft questions with AI" wide>
      {!draft ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)} />
            <SelectField label="How many" options={["3", "4", "5", "6"]} value={count} onChange={(e) => setCount(e.target.value)} />
            <SelectField label="Difficulty" options={["Easy", "Medium", "Hard"]} value={level} onChange={(e) => setLevel(e.target.value as Q["difficulty"])} />
          </div>
          <p className="rounded-2xl bg-violet-soft p-3 text-sm">You review every question before it is added. AI can make mistakes, so check each answer.</p>
          <Button className="w-full" loading={busy} onClick={generate}>
            <BrainIcon width={16} height={16} /> {busy ? "Drafting…" : "Draft questions"}
          </Button>
        </div>
      ) : (
        <div>
          <ul className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
            {draft.map((q, i) => (
              <motion.li key={q.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12 }} className="rounded-2xl bg-app p-3 text-sm">
                <Checkbox checked={keep.includes(q.id)} onChange={(c) => setKeep(c ? [...keep, q.id] : keep.filter((x) => x !== q.id))} label={<b>{q.text}</b>} />
                <p className="ml-9 mt-1 text-muted">
                  Answer:{" "}
                  <b className="text-ink">{q.kind === "numeric" ? q.answer : q.kind === "single" ? q.options[q.answer] : q.answer.map((a) => q.options[a]).join(", ")}</b>
                </p>
              </motion.li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Start over
            </Button>
            <Button className="flex-1" disabled={!keep.length} onClick={() => (onAdd(draft.filter((q) => keep.includes(q.id))), setDraft(null))}>
              Add {keep.length} reviewed
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

function StudentPreview({ open, onClose, title, qs, minutes }: { open: boolean; onClose: () => void; title: string; qs: Q[]; minutes: string }) {
  const [i, setI] = useState(0);
  const q = qs[Math.min(i, qs.length - 1)];
  return (
    <Dialog open={open} onClose={onClose} title="Student preview" wide>
      {q && (
        <>
          <div className="flex items-center justify-between rounded-2xl bg-press px-4 py-3 text-white">
            <span className="truncate font-bold">{title || "Untitled test"}</span>
            <span className="font-extrabold tabular-nums">{minutes}:00</span>
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-muted">
            Question {Math.min(i, qs.length - 1) + 1} of {qs.length} · {q.marks} marks
          </p>
          <p className="mt-1 text-lg font-bold">{q.text || "(no question text)"}</p>
          {q.kind === "numeric" ? (
            <input disabled placeholder="Type your answer" className="mt-3 h-12 w-full rounded-2xl border-[1.5px] border-line bg-white px-4" />
          ) : (
            <ul className="mt-3 space-y-2">
              {q.options.map((o, j) => (
                <li key={j} className="flex min-h-12 items-center gap-3 rounded-2xl border-[1.5px] border-line bg-white px-4 text-sm font-semibold">
                  <span className={`h-5 w-5 border-[1.5px] border-line ${q.kind === "single" ? "rounded-full" : "rounded-md"}`} />
                  {o || `Option ${j + 1}`}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex justify-between">
            <Button variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)}>
              Previous
            </Button>
            <Button variant="dark" disabled={i >= qs.length - 1} onClick={() => setI(i + 1)}>
              Next
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}

/* ═════════ results ═════════ */
export function TestResults({ id }: { id: string }) {
  const [saved, , ready] = useSavedTests();
  const t: TTest | undefined = tutorTests.find((x) => x.id === id) ?? saved.find((x) => x.id === id);
  if (!t && !ready) return <div className="skeleton h-80 rounded-card" />;
  if (!t) return <EmptyState title="Test not found" body="It may have been removed." action={<ButtonLink href="/tutor/tests">All tests</ButtonLink>} />;
  const b = getTBatch(t.batchId)!;
  const people = studentsOf(b.id);
  const rows = t.attempts
    ? people.map((p, i) => ({ p, score: Math.max(0.15, Math.min(1, t.avg + (((i * 37) % 40) - 20) / 100)), mins: 6 + ((i * 7) % 9), tries: 1 + (i % 4 === 0 ? 1 : 0) })).sort((a, b) => b.score - a.score)
    : [];
  const csv = () =>
    download(`${t.title}.csv`, ["Name,Score %,Minutes,Attempts", ...rows.map((r) => `${r.p.name},${Math.round(r.score * 100)},${r.mins},${r.tries}`)].join("\n"), "text/csv");

  return (
    <>
      <PageHead title={t.title} note={b.name} back={{ href: "/tutor/tests", label: "Tests" }} action={rows.length ? <Button variant="ghost" onClick={csv}>Export CSV</Button> : undefined} />
      {!t.attempts ? (
        <EmptyState title="No attempts yet" body={t.status === "scheduled" ? "Results appear here as soon as students start submitting." : "Nobody has taken this test yet."} />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <section className="flex items-center gap-5 rounded-card bg-ink p-6 text-white lg:col-span-5">
            <Ring value={t.avg} size={120} stroke={12} color="var(--color-brand)">
              <span className="text-3xl font-extrabold">
                <Counter value={Math.round(t.avg * 100)} />%
              </span>
            </Ring>
            <div>
              <p className="text-sm text-white/60">Average score</p>
              <p className="mt-1 text-lg font-bold">
                {t.attempts} of {b.seatsFilled} attempted
              </p>
              <p className="text-sm text-white/60">{t.questions} questions</p>
            </div>
          </section>
          <Panel className="lg:col-span-7" aria-labelledby="by-q">
            <h2 id="by-q" className="text-lg font-extrabold">
              Accuracy by topic
            </h2>
            <ul className="mt-3 space-y-3">
              {t.topics.map((x) => (
                <li key={x.topic} className="text-sm">
                  <span className="flex justify-between">
                    <span className="font-semibold">{x.topic}</span>
                    <span className="font-extrabold">{Math.round(x.accuracy * 100)}%</span>
                  </span>
                  <Bar value={x.accuracy} tone={x.accuracy >= 0.7 ? "mint" : x.accuracy >= 0.5 ? "brand" : "danger"} className="mt-1.5 !h-2.5" label={`${x.topic} accuracy`} />
                </li>
              ))}
            </ul>
            {t.topics.some((x) => x.accuracy < 0.5) && <p className="mt-3 rounded-2xl bg-butter/40 p-3 text-sm">Worth a revision: {t.topics.filter((x) => x.accuracy < 0.5).map((x) => x.topic).join(", ")}.</p>}
          </Panel>
          <div className="wob relative lg:col-span-12">
            <Glass most={32} />
            <div className="overflow-x-auto rounded-card">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-muted">
                  <tr>
                    {["#", "Student", "Score", "Time", "Attempts"].map((h) => (
                      <th key={h} scope="col" className="px-4 py-3">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r, i) => (
                    <tr key={r.p.id}>
                      <td className="px-4 py-2.5 font-bold text-muted">{i + 1}</td>
                      <td className="px-4 py-2.5 font-semibold">{r.p.name}</td>
                      <td className="w-48 px-4 py-2.5">
                        <span className="flex items-center gap-2">
                          <b className="w-10">{Math.round(r.score * 100)}%</b>
                          <Bar value={r.score} tone={r.score >= 0.7 ? "mint" : r.score >= 0.4 ? "brand" : "danger"} className="flex-1" label={`${r.p.name} score`} />
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-muted">{r.mins} min</td>
                      <td className="px-4 py-2.5 text-muted">{r.tries}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length < t.attempts && <p className="px-4 py-3 text-xs text-muted">Showing {rows.length} of {t.attempts} attempts in this preview.</p>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
