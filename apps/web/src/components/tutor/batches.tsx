"use client";

/* T-05 Batches list and T-07 Batch detail. */

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { DAY_MS, fmtDate } from "@/lib/student";
import { batchCourse, canGoLive, getTCourse, nextSessionOf, sessionsOf, studentsOf, tutorAssignments, tutorTests, type TBatch, type TSession } from "@/lib/tutor";
import { useNow, useStored } from "@/lib/use-now";
import { CalendarIcon, ChatIcon, CheckIcon, ChecklistIcon, ClockIcon, PlusIcon, TargetIcon, UploadIcon, UsersIcon } from "../icons";
import { Button, ButtonLink, Dialog, EmptyState, Field, TextArea, useToast } from "../kit";
import { Counter } from "../motion";
import { DayPills } from "../kit";
import { Toggle } from "../ui";
import { Chip, KindIcon, PageHead, Panel, PillTabs } from "../student/kit";
import { Uploader, type UpFile } from "../student/uploader";
import { useSessionEdits, useTBatches, type SessionEdit } from "./course-store";
import { BATCH_CHIP, BatchCard, SeatsFill } from "./kit";
import { AttendanceMatrix, StudentsTable } from "./students";
import { Glass } from "../glass";

/* Class plans saved by the batch creator for new batches: ISO date + topic */
export type PlanItem = { iso: string; time: string; topic: string };
export const usePlans = () => useStored<Record<string, PlanItem[]>>("tutor-batch-plans", {});

/* ═════════ T-05 Batches ═════════ */
const TABS = ["Ongoing", "Upcoming", "Draft", "Completed"] as const;
export function TutorBatches() {
  const now = useNow(60_000);
  const toast = useToast();
  const { list, save } = useTBatches();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Ongoing");
  const shown = list.filter((b) => b.status === tab.toLowerCase());
  const counts = Object.fromEntries(TABS.map((t) => [t, list.filter((b) => b.status === t.toLowerCase()).length]));

  const duplicate = (b: TBatch) => {
    const copy: TBatch = { ...b, id: `tb-${Math.random().toString(36).slice(2, 7)}`, name: `${b.name} (next cycle)`, status: "draft", startDay: Math.max(b.startDay + b.weeks * 7, 14), seatsFilled: 0 };
    save(copy);
    setTab("Draft");
    toast({ tone: "success", text: "Draft copy created for the next cycle" });
  };

  return (
    <>
      <PageHead title="Batches" note="Your live cohorts" action={<ButtonLink href="/tutor/batches/new">Create batch</ButtonLink>} />
      <PillTabs tabs={TABS} value={tab} onChange={setTab} label="Batch status" counts={counts} className="mb-5" />
      {shown.length ? (
        <motion.ul layout className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence initial={false}>
            {shown.map((b, i) => (
              <motion.li key={b.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }} exit={{ opacity: 0 }} className="flex flex-col gap-2">
                <BatchCard b={b} now={now} />
                <button onClick={() => duplicate(b)} className="min-h-11 rounded-pill text-sm font-bold text-ink/70 hover:bg-white/70 hover:text-ink">
                  Duplicate for next cycle
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      ) : (
        <EmptyState title={`No ${tab.toLowerCase()} batches`} body="Batches are live cohorts of a course, on fixed weekly days." action={<ButtonLink href="/tutor/batches/new">Create batch</ButtonLink>} />
      )}
    </>
  );
}

/* ═════════ T-07 Batch detail ═════════ */
const D_TABS = ["Overview", "Sessions", "Students", "Attendance", "Materials", "Assignments & tests", "Announcements"] as const;
type DTab = (typeof D_TABS)[number];

export function BatchDetail({ id, initialTab = "Overview" }: { id: string; initialTab?: DTab }) {
  const now = useNow(30_000);
  const router = useRouter();
  const { get, save, ready } = useTBatches();
  const [tab, setTab] = useState<DTab>(initialTab);
  const [post, setPost] = useState(false);
  const b = get(id);
  if (!ready) return <div className="skeleton h-80 rounded-card" aria-busy="true" aria-label="Loading batch" />;
  if (!b) return <EmptyState title="Batch not found" body="It may have been removed, or it belongs to another tutor." action={<Button onClick={() => router.push("/tutor/batches")}>All batches</Button>} />;
  const course = getTCourse(b.courseId) ?? batchCourse(b);
  const next = now ? nextSessionOf(b.id, now) : undefined;
  const [tone, label] = BATCH_CHIP[b.status];

  return (
    <>
      <PageHead title="" back={{ href: "/tutor/batches", label: "Batches" }} />
      <motion.header initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="relative isolate mb-5 overflow-hidden rounded-card bg-ink p-6 text-white sm:p-7">
        <span aria-hidden className="absolute -right-16 -top-16 -z-10 h-56 w-56 rounded-full bg-violet/35 blur-3xl" />
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone={tone}>{label}</Chip>
              <span className="text-sm font-semibold text-brand">{course.title}</span>
            </div>
            <h1 className="mt-2 text-[clamp(1.6rem,1.3rem+1.2vw,2.4rem)] font-extrabold leading-tight tracking-tight">{b.name}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-white/70">
              <DayPills days={b.days} dark />
              <span className="inline-flex items-center gap-1.5">
                <ClockIcon width={14} height={14} /> {b.time} IST · {b.durationMin} min
              </span>
            </p>
          </div>
          <div className="w-full max-w-60">
            <SeatsFill filled={b.seatsFilled} total={b.seatsTotal} min={b.status === "upcoming" ? b.minStudents : undefined} dark />
            <p className="mt-2 text-sm text-white/70">{next ? `Next class: ${next.day === 0 ? "Today" : fmtDate(now + next.day * DAY_MS)}, ${next.time}` : b.status === "upcoming" ? `Starts in ${b.startDay} days` : "No upcoming classes"}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {next && (
            <Link href={`/tutor/sessions/${next.id}`} className={`inline-flex min-h-12 items-center gap-2 rounded-pill px-5 font-bold ${now && canGoLive(next, now) ? "bg-live text-white" : "bg-brand text-ink"}`}><Liquid />
              {now && canGoLive(next, now) ? "Go live" : "Set up next class"}
            </Link>
          )}
          <button onClick={() => setPost(true)} className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-white/10 px-5 font-bold hover:bg-white/15"><Liquid clear />
            <ChatIcon width={16} height={16} /> Announce
          </button>
          <button onClick={() => setTab("Students")} className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-white/10 px-5 font-bold hover:bg-white/15"><Liquid clear />
            <UsersIcon width={16} height={16} /> Students
          </button>
          {b.status === "draft" && (
            <button onClick={() => save({ ...b, status: "upcoming" })} className="inline-flex min-h-12 items-center rounded-pill bg-white px-5 font-bold text-ink"><Liquid clear />
              Publish batch
            </button>
          )}
        </div>
      </motion.header>

      <PillTabs tabs={D_TABS} value={tab} onChange={setTab} label="Batch sections" className="mb-5" />
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
          {tab === "Overview" && <Overview b={b} onPost={() => setPost(true)} />}
          {tab === "Sessions" && <Sessions b={b} now={now} />}
          {tab === "Students" && <StudentsTable b={b} />}
          {tab === "Attendance" && <AttendanceMatrix b={b} />}
          {tab === "Materials" && <Materials b={b} now={now} />}
          {tab === "Assignments & tests" && <Shortcuts b={b} />}
          {tab === "Announcements" && <Announcements b={b} />}
        </motion.div>
      </AnimatePresence>
      <AnnounceDialog open={post} onClose={() => setPost(false)} b={b} />
    </>
  );
}

/* ───────── overview ───────── */
function Overview({ b, onPost }: { b: TBatch; onPost: () => void }) {
  const people = studentsOf(b.id);
  const att = people.length ? Math.round(people.reduce((s, p) => s + p.attendance, 0) / people.length) : 0;
  const sub = people.length ? Math.round((people.reduce((s, p) => s + p.done, 0) / people.reduce((s, p) => s + p.of, 0)) * 100) : 0;
  const [posts] = useAnnouncements(b.id);
  const stats = [
    { v: b.seatsFilled, u: "", l: "Enrolled", Icon: UsersIcon, tone: "bg-brand-soft text-brand-deep" },
    { v: att, u: "%", l: "Attendance average", Icon: CalendarIcon, tone: "bg-violet-soft text-violet-deep" },
    { v: sub, u: "%", l: "Assignments submitted", Icon: ChecklistIcon, tone: "bg-mint/40 text-ink" },
  ];
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {stats.map((s, i) => (
        <motion.section key={s.l} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="wob relative rounded-card p-5">
          <Glass most={32} />
          <span className={`grid h-10 w-10 place-items-center rounded-xl ${s.tone}`}>
            <s.Icon width={18} height={18} />
          </span>
          <p className="mt-4 text-4xl font-extrabold">
            <Counter value={s.v} />
            {s.u}
          </p>
          <p className="text-sm font-semibold text-muted">{s.l}</p>
        </motion.section>
      ))}
      <Panel className="lg:col-span-3" aria-labelledby="latest">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="latest" className="text-lg font-extrabold">
            Announcements
          </h2>
          <Button variant="dark" onClick={onPost}>
            New announcement
          </Button>
        </div>
        <AnnouncementList list={posts} />
      </Panel>
    </div>
  );
}

/* ───────── sessions ───────── */
function Sessions({ b, now }: { b: TBatch; now: number }) {
  const toast = useToast();
  const { apply, edit } = useSessionEdits();
  const [plans] = usePlans();
  const [move, setMove] = useState<TSession | null>(null);
  const [cancel, setCancel] = useState<TSession | null>(null);
  const [topic, setTopic] = useState<{ id: string; v: string } | null>(null);
  const [killBatch, setKillBatch] = useState(false);
  const list = sessionsOf(b.id).map(apply);
  const plan = plans[b.id];

  if (!list.length)
    return plan?.length ? (
      <Panel>
        <h2 className="font-extrabold">Planned classes</h2>
        <ol className="mt-3 space-y-2">
          {plan.map((p, i) => (
            <li key={p.iso + i} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-sm">
              <span className="w-10 font-extrabold text-muted">#{i + 1}</span>
              <span className="w-28 shrink-0 font-bold">{p.iso}</span>
              <span className="min-w-0 flex-1 truncate">{p.topic}</span>
              <span className="text-muted">{p.time}</span>
            </li>
          ))}
        </ol>
      </Panel>
    ) : (
      <EmptyState title="No classes yet" body="Classes appear here once the batch is scheduled." />
    );

  const STATUS: Record<string, [Parameters<typeof Chip>[0]["tone"], string]> = { done: ["mint", "Done"], scheduled: ["violet", "Scheduled"], cancelled: ["danger", "Cancelled"] };
  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {list.map((s) => {
          const [tone, label] = STATUS[s.status];
          const live = now > 0 && canGoLive(s, now);
          return (
            <li key={s.id} className={`flex flex-wrap items-center gap-3 rounded-[24px] p-3 sm:flex-nowrap sm:p-4 ${s.status === "cancelled" ? "bg-white/40" : "wob relative"}`}>
              {s.status !== "cancelled" && <Glass most={24} />}
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-app text-sm font-extrabold">#{s.n}</span>
              <span className="min-w-0 flex-1">
                {topic?.id === s.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      edit(s.id, { topic: topic.v.trim() });
                      setTopic(null);
                      toast({ tone: "success", text: "Topic saved" });
                    }}
                    className="flex gap-2"
                  >
                    <label className="min-w-0 flex-1">
                      <span className="sr-only">Topic</span>
                      <input autoFocus value={topic.v} onChange={(e) => setTopic({ id: s.id, v: e.target.value })} className="h-11 w-full rounded-xl border-[1.5px] border-brand bg-white px-3 text-sm outline-none" />
                    </label>
                    <button type="submit" className="min-h-11 rounded-pill bg-ink px-4 text-sm font-bold text-white"><Liquid />
                      Save
                    </button>
                  </form>
                ) : (
                  <span className={`block truncate font-bold ${s.status === "cancelled" ? "text-muted line-through" : ""}`}>{s.topic || <span className="text-danger">Topic not set</span>}</span>
                )}
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted">
                  {now ? fmtDate(now + s.day * DAY_MS) : ""}, {s.time} · {s.durationMin} min
                  {s.moved && <Chip tone="violet">Moved</Chip>}
                  {s.status === "done" && s.attended !== undefined && <span>· {s.attended} attended</span>}
                  {s.status === "cancelled" && s.reason && <span>· “{s.reason}”</span>}
                </span>
              </span>
              <Chip tone={tone}>{label}</Chip>
              {s.status === "scheduled" && (
                <span className="flex w-full flex-wrap gap-1 sm:w-auto">
                  <Link href={`/tutor/sessions/${s.id}`} className={`inline-flex min-h-11 items-center rounded-pill px-4 text-sm font-bold ${live ? "bg-live text-white" : "bg-ink text-white"}`}><Liquid />
                    {live ? "Go live" : "Open"}
                  </Link>
                  <button onClick={() => setTopic({ id: s.id, v: s.topic })} className="min-h-11 rounded-pill px-3 text-sm font-bold hover:bg-ink/5">
                    Edit topic
                  </button>
                  <button onClick={() => setMove(s)} className="min-h-11 rounded-pill px-3 text-sm font-bold hover:bg-ink/5">
                    Reschedule
                  </button>
                  <button onClick={() => setCancel(s)} className="min-h-11 rounded-pill px-3 text-sm font-bold text-danger hover:bg-danger/10">
                    Cancel
                  </button>
                </span>
              )}
              {s.status === "done" && <span className="text-xs font-semibold text-muted">Recording saved</span>}
            </li>
          );
        })}
      </ul>
      {b.status !== "completed" && (
        <div className="rounded-card border-[1.5px] border-danger/30 bg-danger/5 p-5">
          <p className="font-extrabold text-danger">Cancel the whole batch</p>
          <p className="mt-1 text-sm text-muted">Every enrolled student is refunded in full and told straight away. This cannot be undone.</p>
          <Button variant="ghost" className="mt-3 !border-danger/40 !text-danger" onClick={() => setKillBatch(true)}>
            Cancel batch
          </Button>
        </div>
      )}

      <RescheduleDialog s={move} now={now} count={b.seatsFilled} onClose={() => setMove(null)} onSave={(e) => (edit(move!.id, e), setMove(null))} />
      <CancelDialog s={cancel} count={b.seatsFilled} onClose={() => setCancel(null)} onSave={(reason) => (edit(cancel!.id, { status: "cancelled", reason }), setCancel(null))} />
      <CancelBatchDialog b={b} open={killBatch} onClose={() => setKillBatch(false)} />
    </div>
  );
}

function RescheduleDialog({ s, now, count, onClose, onSave }: { s: TSession | null; now: number; count: number; onClose: () => void; onSave: (e: SessionEdit) => void }) {
  const toast = useToast();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const today = now ? new Date(now).toISOString().slice(0, 10) : "";
  return (
    <Dialog open={!!s} onClose={onClose} title="Move this class">
      {s && (
        <>
          <p className="text-sm text-muted">
            #{s.n} {s.topic || "Untitled class"}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Field label="New date" type="date" min={today} value={date} onChange={(e) => (setDate(e.target.value), setErr(""))} error={err} />
            <Field label="Start time (IST)" type="time" value={time || s.time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <TextArea label="Note to students" rows={2} className="mt-4" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Moving for a university exam" />
          <p className="mt-3 rounded-2xl bg-violet-soft p-3 text-sm">All {count} students get an instant email, app and WhatsApp message.</p>
          <Button
            className="mt-4 w-full"
            onClick={() => {
              if (!date) return setErr("Pick a date");
              const day = Math.round((new Date(`${date}T00:00:00`).getTime() - new Date(today + "T00:00:00").getTime()) / DAY_MS);
              onSave({ day, time: time || s.time, moved: true });
              toast({ tone: "success", text: `Moved. ${count} students notified.` });
              setDate("");
              setNote("");
            }}
          >
            Move and notify
          </Button>
        </>
      )}
    </Dialog>
  );
}

function CancelDialog({ s, count, onClose, onSave }: { s: TSession | null; count: number; onClose: () => void; onSave: (reason: string) => void }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  return (
    <Dialog open={!!s} onClose={onClose} title="Cancel this class?">
      <TextArea label="Reason (students will see this)" rows={3} autoFocus value={reason} onChange={(e) => (setReason(e.target.value), setErr(""))} error={err} />
      <p className="mt-3 text-sm text-muted">{count} students are notified straight away. Plan a make-up class from Reschedule on another date.</p>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onClose}>
          Keep class
        </Button>
        <Button
          variant="dark"
          className="!bg-danger"
          onClick={() => {
            if (reason.trim().length < 5) return setErr("Add a short reason");
            onSave(reason.trim());
            setReason("");
            toast({ tone: "success", text: `Class cancelled. ${count} students notified.` });
          }}
        >
          Cancel class
        </Button>
      </div>
    </Dialog>
  );
}

function CancelBatchDialog({ b, open, onClose }: { b: TBatch; open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [typed, setTyped] = useState("");
  const ok = typed.trim() === b.name;
  return (
    <Dialog open={open} onClose={onClose} title="Cancel the whole batch?">
      <p className="text-muted">
        All {b.seatsFilled} students get a full refund and a message. Classes, chat and materials close. Type <b className="text-ink">{b.name}</b> to confirm.
      </p>
      <Field label="Batch name" className="mt-4" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
      <Button
        variant="dark"
        className="mt-4 w-full !bg-danger"
        disabled={!ok}
        onClick={() => {
          onClose();
          setTyped("");
          toast({ tone: "info", text: "Cancellation sent to the team. Refunds start once they confirm." });
        }}
      >
        Cancel batch and refund everyone
      </Button>
    </Dialog>
  );
}

/* ───────── materials ───────── */
type Material = { id: string; name: string; kind: "pdf" | "slides" | "code" | "link"; folder: string; from: string };
function Materials({ b, now }: { b: TBatch; now: number }) {
  const toast = useToast();
  const [items, setItems] = useStored<Material[]>(`materials-${b.id}`, [
    { id: "m1", name: "Knapsack practice list.pdf", kind: "pdf", folder: "Dynamic programming", from: "" },
    { id: "m2", name: "Trees cheat sheet.pdf", kind: "pdf", folder: "Trees", from: "" },
    { id: "m3", name: "LCA visualiser", kind: "link", folder: "Trees", from: "" },
  ]);
  const [files, setFiles] = useState<UpFile[]>([]);
  const [folder, setFolder] = useState("General");
  const [from, setFrom] = useState("");
  const [link, setLink] = useState("");
  const folders = [...new Set(["General", ...items.map((i) => i.folder)])];
  const today = now ? new Date(now).toISOString().slice(0, 10) : "";
  const kindOf = (n: string): Material["kind"] => (/\.(pdf)$/i.test(n) ? "pdf" : /\.(pptx?|key)$/i.test(n) ? "slides" : "code");
  const add = () => {
    const done = files.filter((f) => f.progress >= 100 && !f.error);
    const linkOk = /^https:\/\/\S+\.\S+/.test(link);
    if (!done.length && !linkOk) return toast({ tone: "error", text: "Upload a file or paste a https:// link first" });
    const next: Material[] = [...done.map((f) => ({ id: `f${f.id}`, name: f.name, kind: kindOf(f.name), folder, from })), ...(linkOk ? [{ id: `l${items.length}`, name: link.replace(/^https:\/\//, ""), kind: "link" as const, folder, from }] : [])];
    setItems([...next, ...items]);
    setFiles([]);
    setLink("");
    toast({ tone: "success", text: `${next.length} added to ${folder}` });
  };
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
      <Panel className="space-y-4">
        <h2 className="font-extrabold">Add materials</h2>
        <Uploader label="Files" accept={["pdf", "ppt", "pptx", "zip", "py", "cpp", "java", "js"]} maxMb={50} value={files} onChange={setFiles} />
        <Field label="Or a link" type="url" placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold">
            Folder
            <input list="folders" value={folder} onChange={(e) => setFolder(e.target.value)} className="mt-1.5 h-12 w-full rounded-2xl border-[1.5px] border-line bg-white px-3 font-medium outline-none focus:border-brand" />
            <datalist id="folders">
              {folders.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
          </label>
          <Field label="Visible from" type="date" min={today} value={from} onChange={(e) => setFrom(e.target.value)} hint="Empty = now" />
        </div>
        <Button className="w-full" onClick={add}>
          <UploadIcon width={16} height={16} /> Add to batch
        </Button>
      </Panel>
      <div className="space-y-4">
        {folders
          .filter((f) => items.some((i) => i.folder === f))
          .map((f) => (
            <Panel key={f} aria-label={f}>
              <h3 className="font-extrabold">{f}</h3>
              <ul className="mt-2 space-y-1.5">
                {items
                  .filter((i) => i.folder === f)
                  .map((i) => (
                    <li key={i.id} className="flex items-center gap-3 rounded-2xl bg-white p-2 pr-3">
                      <KindIcon kind={i.kind} size={40} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold">{i.name}</span>
                        <span className="text-xs text-muted">{i.from ? `Visible from ${i.from}` : "Visible now"}</span>
                      </span>
                      <button
                        onClick={() => {
                          const before = items;
                          setItems(items.filter((x) => x.id !== i.id));
                          toast({ tone: "success", text: "Removed", action: { label: "Undo", run: () => setItems(before) } });
                        }}
                        className="min-h-11 rounded-pill px-3 text-xs font-bold text-danger hover:bg-danger/10"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
              </ul>
            </Panel>
          ))}
      </div>
    </div>
  );
}

/* ───────── assignments & tests shortcuts ───────── */
function Shortcuts({ b }: { b: TBatch }) {
  const as = tutorAssignments.filter((a) => a.batchId === b.id);
  const ts = tutorTests.filter((t) => t.batchId === b.id);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Panel aria-labelledby="sc-a">
        <div className="flex items-center justify-between gap-2">
          <h2 id="sc-a" className="flex items-center gap-2 font-extrabold">
            <ChecklistIcon width={18} height={18} /> Assignments
          </h2>
          <ButtonLink href={`/tutor/assignments?new=${b.id}`} variant="dark">
            <PlusIcon width={15} height={15} /> New
          </ButtonLink>
        </div>
        <ul className="mt-3 space-y-2">
          {as.map((a) => (
            <li key={a.id}>
              <Link href={`/tutor/assignments/${a.id}`} className="flex min-h-12 items-center justify-between gap-2 rounded-2xl bg-white p-3 text-sm font-bold hover:bg-app">
                {a.title} <span className="text-muted">Grade →</span>
              </Link>
            </li>
          ))}
          {!as.length && <li className="text-sm text-muted">No assignments yet.</li>}
        </ul>
      </Panel>
      <Panel aria-labelledby="sc-t">
        <div className="flex items-center justify-between gap-2">
          <h2 id="sc-t" className="flex items-center gap-2 font-extrabold">
            <TargetIcon width={18} height={18} /> Tests
          </h2>
          <ButtonLink href={`/tutor/tests/new?batch=${b.id}`} variant="dark">
            <PlusIcon width={15} height={15} /> New
          </ButtonLink>
        </div>
        <ul className="mt-3 space-y-2">
          {ts.map((t) => (
            <li key={t.id}>
              <Link href={`/tutor/tests/${t.id}`} className="flex min-h-12 items-center justify-between gap-2 rounded-2xl bg-white p-3 text-sm font-bold hover:bg-app">
                {t.title} <span className="text-muted">Results →</span>
              </Link>
            </li>
          ))}
          {!ts.length && <li className="text-sm text-muted">No tests yet.</li>}
        </ul>
      </Panel>
    </div>
  );
}

/* ───────── announcements ───────── */
type Post = { id: string; text: string; channels: string[]; ago: string };
function useAnnouncements(batchId: string) {
  return useStored<Post[]>(`announce-${batchId}`, [{ id: "p1", text: "Bring your trees doubts to Friday's class. We will do 3 LCA variations live.", channels: ["In-app", "Email"], ago: "2 hr ago" }]);
}
function AnnouncementList({ list }: { list: Post[] }) {
  return (
    <ul className="mt-3 space-y-2">
      <AnimatePresence initial={false}>
        {list.map((p) => (
          <motion.li key={p.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-white p-3 text-sm">
            <span className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
              {p.ago} ·{" "}
              {p.channels.map((c) => (
                <Chip key={c}>{c}</Chip>
              ))}
            </span>
            {p.text}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
function Announcements({ b }: { b: TBatch }) {
  const [list] = useAnnouncements(b.id);
  const [open, setOpen] = useState(false);
  return (
    <Panel>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">Announcements</h2>
        <Button onClick={() => setOpen(true)}>New announcement</Button>
      </div>
      <AnnouncementList list={list} />
      <AnnounceDialog open={open} onClose={() => setOpen(false)} b={b} />
    </Panel>
  );
}
function AnnounceDialog({ open, onClose, b }: { open: boolean; onClose: () => void; b: TBatch }) {
  const toast = useToast();
  const [list, setList] = useAnnouncements(b.id);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [ch, setCh] = useState({ "In-app": true, Email: true, WhatsApp: false });
  return (
    <Dialog open={open} onClose={onClose} title={`Announce to ${b.name}`}>
      <TextArea label="Message" rows={4} autoFocus maxLength={1000} value={text} onChange={(e) => (setText(e.target.value), setErr(""))} error={err} hint={`${text.length}/1000`} />
      <ul className="mt-4 space-y-2">
        {(Object.keys(ch) as (keyof typeof ch)[]).map((k) => (
          <li key={k} className="flex items-center justify-between rounded-2xl bg-app px-4 py-2">
            <span className="font-semibold">{k}</span>
            <Toggle on={ch[k]} label={`Send by ${k}`} onChange={() => setCh({ ...ch, [k]: !ch[k] })} />
          </li>
        ))}
      </ul>
      <Button
        className="mt-4 w-full"
        onClick={() => {
          const channels = Object.entries(ch)
            .filter(([, v]) => v)
            .map(([k]) => k);
          if (text.trim().length < 5) return setErr("Write a little more first");
          if (!channels.length) return setErr("Pick at least one channel");
          setList([{ id: String(list.length + 2), text: text.trim(), channels, ago: "Just now" }, ...list]);
          setText("");
          onClose();
          toast({ tone: "success", text: `Sent to ${b.seatsFilled} students` });
        }}
      >
        <CheckIcon width={16} height={16} /> Send to {b.seatsFilled} students
      </Button>
    </Dialog>
  );
}

/* ═════════ T-10 page wrapper ═════════ */
export function BatchStudents({ id }: { id: string }) {
  const { get, ready } = useTBatches();
  const b = get(id);
  if (!ready) return <div className="skeleton h-80 rounded-card" />;
  if (!b) return <EmptyState title="Batch not found" body="It may have been removed." action={<ButtonLink href="/tutor/batches">All batches</ButtonLink>} />;
  return (
    <>
      <PageHead title="Students" note={b.name} back={{ href: `/tutor/batches/${b.id}`, label: "Batch" }} />
      <StudentsTable b={b} />
    </>
  );
}
