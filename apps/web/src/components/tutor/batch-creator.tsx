"use client";

/* T-06 Batch creator: course → dates → weekly schedule → seats and price → preview of every class → publish.
   Blocks clashes with the tutor's other batches and warns about public holidays. */

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState, type MouseEvent } from "react";
import { DAY_MS } from "@/lib/student";
import { tutorBatches, tutorCourses, type TBatch } from "@/lib/tutor";
import { useNow } from "@/lib/use-now";
import { ArrowLeft, ArrowRight, CalendarIcon, CheckIcon, ClockIcon, CloseIcon, PlusIcon } from "../icons";
import { Button, ButtonLink, Field, SelectField } from "../kit";
import { burstConfetti } from "../motion";
import { Chip, PageHead, Panel } from "../student/kit";
import { useTBatches } from "./course-store";
import { usePlans, type PlanItem } from "./batches";
import { money } from "./kit";

const STEPS = ["Course", "Dates", "Schedule", "Seats and price", "Preview"] as const;
const DAYS = [1, 2, 3, 4, 5, 6, 0];
const DAY_LABEL = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HOLIDAYS: Record<string, string> = {
  "2026-12-25": "Christmas",
  "2027-01-01": "New Year's Day",
  "2027-01-14": "Makar Sankranti / Pongal",
  "2027-01-26": "Republic Day",
  "2027-03-22": "Holi",
  "2027-03-10": "Maha Shivaratri",
};
type Slot = { days: number[]; time: string; mins: number };
type Form = { courseId: string; name: string; start: string; end: string; slots: Slot[]; seats: string; min: string; price: string; closeHours: string };
type ClassDate = { key: string; iso: string; time: string; mins: number; topic: string; clash?: string; holiday?: string };

const iso = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const nice = (isoDate: string) => new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(new Date(`${isoDate}T00:00:00`));

/* Which of the tutor's own batches (if any) has a class at the same time */
function clashFor(isoDate: string, time: string, mins: number, now: number) {
  const t = new Date(`${isoDate}T00:00:00`).getTime();
  const offset = Math.round((t - new Date(`${iso(now)}T00:00:00`).getTime()) / DAY_MS);
  const wd = new Date(t).getDay();
  return tutorBatches.find(
    (b) =>
      (b.status === "ongoing" || b.status === "upcoming") &&
      offset >= b.startDay &&
      offset < b.startDay + b.weeks * 7 &&
      b.days.includes(wd) &&
      toMin(time) < toMin(b.time) + b.durationMin &&
      toMin(b.time) < toMin(time) + mins,
  )?.name;
}

/* Every class the schedule produces, with clash and holiday flags */
function generate(f: Form, now: number): ClassDate[] {
  if (!f.start || !f.end || !now) return [];
  const course = tutorCourses.find((c) => c.id === f.courseId);
  const topics = course?.modules.flatMap((m) => m.lectures.map((l) => l.title)) ?? [];
  const startT = new Date(`${f.start}T00:00:00`).getTime();
  const endT = new Date(`${f.end}T00:00:00`).getTime();
  const out: ClassDate[] = [];
  for (let t = startT; t <= endT && out.length < 120; t += DAY_MS) {
    const wd = new Date(t).getDay();
    for (const s of f.slots) {
      if (!s.days.includes(wd) || !s.time) continue;
      const d = iso(t);
      out.push({ key: `${d}-${s.time}`, iso: d, time: s.time, mins: s.mins, topic: topics[out.length] ?? `Practice and doubts ${out.length - topics.length + 1}`, clash: clashFor(d, s.time, s.mins, now), holiday: HOLIDAYS[d] });
    }
  }
  return out;
}

export function BatchCreator() {
  const now = useNow(60_000);
  const { save } = useTBatches();
  const [, setPlans] = usePlans();
  const published = tutorCourses.filter((c) => c.status === "published");
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [f, setF] = useState<Form>({ courseId: published[0].id, name: "", start: "", end: "", slots: [{ days: [1, 3, 5], time: "19:00", mins: 90 }], seats: "60", min: "20", price: String(published[0].pricePaise / 100), closeHours: "2" });
  const [removed, setRemoved] = useState<string[]>([]);
  const [moved, setMoved] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<TBatch | null>(null);
  const set = (p: Partial<Form>) => {
    setF({ ...f, ...p });
    setErrors({});
  };
  const today = now ? iso(now) : "";
  const all = generate(f, now).map((c) => (moved[c.key] ? { ...c, iso: moved[c.key], holiday: HOLIDAYS[moved[c.key]], clash: clashFor(moved[c.key], c.time, c.mins, now) } : c));
  const classes = all.filter((c) => !removed.includes(c.key));
  const clashes = classes.filter((c) => c.clash);
  const course = tutorCourses.find((c) => c.id === f.courseId)!;

  const check = (i: number) => {
    const e: Record<string, string> = {};
    if (i === 0 && f.name.trim().length < 3) e.name = "Give the batch a short name, like “Jan evening batch”";
    if (i === 1) {
      if (!f.start) e.start = "Pick a start date";
      else if (f.start < today) e.start = "Start date is in the past";
      if (!f.end) e.end = "Pick an end date";
      else if (f.start && f.end <= f.start) e.end = "End date must be after the start date";
    }
    if (i === 2) {
      if (f.slots.some((s) => !s.days.length)) e.slots = "Each slot needs at least one day";
      else if (!classes.length) e.slots = "This schedule produces no classes between your dates";
    }
    if (i === 3) {
      const seats = Number(f.seats);
      const min = Number(f.min);
      if (!(seats >= 5 && seats <= 500)) e.seats = "Between 5 and 500 seats";
      if (!(min >= 1 && min <= seats)) e.min = "Must be between 1 and the seat limit";
      if (!(Number(f.price) >= 99)) e.price = "Minimum ₹99";
    }
    setErrors(e);
    return !Object.keys(e).length;
  };
  const go = (to: number) => {
    if (to > step && !check(step)) return;
    setDir(to > step ? 1 : -1);
    setStep(to);
  };
  const publish = (e: MouseEvent) => {
    if (clashes.length) return;
    const startDay = Math.round((new Date(`${f.start}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / DAY_MS);
    const b: TBatch = {
      id: `tb-${Math.random().toString(36).slice(2, 7)}`,
      courseId: f.courseId,
      name: f.name.trim(),
      status: "upcoming",
      days: [...new Set(f.slots.flatMap((s) => s.days))],
      time: f.slots[0].time,
      durationMin: f.slots[0].mins,
      startDay,
      weeks: Math.max(1, Math.ceil(classes.length / Math.max(1, f.slots.reduce((n, s) => n + s.days.length, 0)))),
      seatsTotal: Number(f.seats),
      seatsFilled: 0,
      minStudents: Number(f.min),
      pricePaise: Number(f.price) * 100,
    };
    save(b);
    setPlans((p) => ({ ...p, [b.id]: classes.map((c): PlanItem => ({ iso: c.iso, time: c.time, topic: c.topic })) }));
    burstConfetti(e.clientX, e.clientY, 40);
    setDone(b);
  };

  if (done)
    return (
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto max-w-lg pt-8 text-center">
        <motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 12 }} className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-success text-white">
          <CheckIcon width={36} height={36} strokeWidth={3} />
        </motion.span>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight">{done.name} is live</h1>
        <p className="mt-2 text-muted">
          {classes.length} classes are scheduled. Students can enroll on the {course.title} page until {f.closeHours} hours before the first class.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <ButtonLink href={`/tutor/batches/${done.id}`} arrow>
            Open batch
          </ButtonLink>
          <ButtonLink href="/tutor/batches" variant="ghost">
            All batches
          </ButtonLink>
        </div>
      </motion.div>
    );

  return (
    <>
      <PageHead title="Create a batch" note={`Step ${step + 1} of ${STEPS.length + 1}`} back={{ href: "/tutor/batches", label: "Batches" }} />
      <ol className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" aria-label="Steps">
        {[...STEPS, "Publish"].map((s, i) => (
          <li key={s} className="shrink-0">
            <button
              onClick={() => i < step && go(i)}
              disabled={i >= step}
              aria-current={i === step ? "step" : undefined}
              className={`flex min-h-11 items-center gap-2 rounded-pill px-3 pr-4 text-sm font-bold transition-colors ${i === step ? "bg-ink text-white" : i < step ? "bg-white text-ink hover:bg-white/80" : "bg-white/40 text-muted"}`}
            >
              <span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${i < step ? "bg-success text-white" : i === step ? "bg-brand text-ink" : "bg-ink/10"}`}>{i < step ? <CheckIcon width={12} height={12} strokeWidth={3} /> : i + 1}</span>
              {s}
            </button>
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <div className="min-w-0 overflow-hidden">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div key={step} custom={dir} initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }} transition={{ type: "spring", stiffness: 300, damping: 30 }}>
              {step === 0 && (
                <Panel className="space-y-4">
                  <SelectField label="Course" options={published.map((c) => c.title)} value={course.title} onChange={(e) => {
                    const c = published.find((x) => x.title === e.target.value)!;
                    set({ courseId: c.id, price: String(c.pricePaise / 100) });
                  }} />
                  <p className="text-xs text-muted">Only approved courses can have batches. Drafts appear here once approved.</p>
                  <Field label="Batch name" autoFocus value={f.name} maxLength={50} placeholder="e.g. Jan evening batch" onChange={(e) => set({ name: e.target.value })} error={errors.name} />
                </Panel>
              )}
              {step === 1 && (
                <Panel className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Start date" type="date" min={today} value={f.start} onChange={(e) => set({ start: e.target.value })} error={errors.start} />
                    <Field label="End date" type="date" min={f.start || today} value={f.end} onChange={(e) => set({ end: e.target.value })} error={errors.end} />
                  </div>
                  {f.start && f.end && f.end > f.start && (
                    <p className="rounded-2xl bg-violet-soft p-3 text-sm font-semibold">
                      {Math.round((new Date(f.end).getTime() - new Date(f.start).getTime()) / DAY_MS / 7)} weeks · {course.modules.reduce((n, m) => n + m.lectures.length, 0)} lectures in the syllabus
                    </p>
                  )}
                </Panel>
              )}
              {step === 2 && <ScheduleStep f={f} set={set} error={errors.slots} count={classes.length} />}
              {step === 3 && (
                <Panel className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Seat limit" type="number" inputMode="numeric" min={5} max={500} value={f.seats} onChange={(e) => set({ seats: e.target.value })} error={errors.seats} />
                    <Field label="Minimum students to run" type="number" inputMode="numeric" min={1} value={f.min} onChange={(e) => set({ min: e.target.value })} error={errors.min} hint="Below this, we contact you before the start" />
                    <Field label="Price for this batch" prefix="₹" inputMode="numeric" value={f.price} onChange={(e) => set({ price: e.target.value.replace(/\D/g, "") })} error={errors.price} hint={`Course price is ${money(course.pricePaise)}`} />
                    <SelectField label="Enrollment closes" options={["1", "2", "6", "12", "24"]} value={f.closeHours} onChange={(e) => set({ closeHours: e.target.value })} />
                  </div>
                  <p className="-mt-2 text-xs text-muted">Hours before the first class.</p>
                </Panel>
              )}
              {step === 4 && (
                <PreviewStep classes={all} removed={removed} today={today} onRemove={(k) => setRemoved((r) => (r.includes(k) ? r.filter((x) => x !== k) : [...r, k]))} onMove={(k, d) => setMoved({ ...moved, [k]: d })} />
              )}
              {step === 5 && (
                <Panel>
                  <h2 className="text-xl font-extrabold">Ready to publish?</h2>
                  <dl className="mt-4 divide-y divide-line text-sm">
                    {[
                      ["Course", course.title],
                      ["Batch", f.name],
                      ["Dates", f.start && f.end ? `${nice(f.start)} to ${nice(f.end)}` : ""],
                      ["Classes", `${classes.length}, ${f.slots.map((s) => `${s.days.map((d) => DAY_LABEL[d]).join(", ")} at ${s.time} IST`).join("; ")}`],
                      ["Seats", `${f.seats} (runs with ${f.min}+)`],
                      ["Price", money(Number(f.price) * 100)],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4 py-2.5">
                        <dt className="text-muted">{k}</dt>
                        <dd className="text-right font-bold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  {clashes.length > 0 && (
                    <p role="alert" className="mt-4 rounded-2xl bg-danger/10 p-3 text-sm font-semibold text-danger">
                      {clashes.length} {clashes.length === 1 ? "class clashes" : "classes clash"} with your other batches. Go back to Preview to move or remove them.
                    </p>
                  )}
                  <Button className="mt-5 w-full" disabled={clashes.length > 0} onClick={publish}>
                    Publish batch
                  </Button>
                </Panel>
              )}
            </motion.div>
          </AnimatePresence>
          <div className="mt-4 flex justify-between gap-2">
            <Button variant="ghost" onClick={() => go(step - 1)} disabled={step === 0}>
              <ArrowLeft width={16} height={16} /> Back
            </Button>
            {step < 5 && (
              <Button variant="dark" onClick={() => go(step + 1)}>
                Next <ArrowRight width={16} height={16} />
              </Button>
            )}
          </div>
        </div>

        <Panel className="lg:sticky lg:top-6" aria-label="Summary">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Summary</p>
          <p className="mt-1 font-extrabold">{f.name || "Untitled batch"}</p>
          <p className="text-sm text-muted">{course.title}</p>
          <div className="mt-4 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-2xl bg-white py-3">
              <motion.p key={classes.length} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="text-2xl font-extrabold">
                {classes.length}
              </motion.p>
              <p className="text-xs text-muted">classes</p>
            </div>
            <div className="rounded-2xl bg-white py-3">
              <p className={`text-2xl font-extrabold ${clashes.length ? "text-danger" : ""}`}>{clashes.length}</p>
              <p className="text-xs text-muted">clashes</p>
            </div>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
            <ClockIcon width={13} height={13} /> All times are IST (UTC+5:30)
          </p>
          <Link href="/tutor/batches" className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-muted hover:text-ink">
            Save nothing and leave
          </Link>
        </Panel>
      </div>
    </>
  );
}

function ScheduleStep({ f, set, error, count }: { f: Form; set: (p: Partial<Form>) => void; error?: string; count: number }) {
  const setSlot = (i: number, p: Partial<Slot>) => set({ slots: f.slots.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  return (
    <div className="space-y-3">
      {f.slots.map((s, i) => (
        <Panel key={i} className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold">Slot {i + 1}</h3>
            {f.slots.length > 1 && (
              <button onClick={() => set({ slots: f.slots.filter((_, j) => j !== i) })} aria-label={`Remove slot ${i + 1}`} className="grid h-11 w-11 place-items-center rounded-full hover:bg-danger/10 hover:text-danger">
                <CloseIcon width={16} height={16} />
              </button>
            )}
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Days</legend>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d) => {
                const on = s.days.includes(d);
                return (
                  <motion.button
                    key={d}
                    whileTap={{ scale: 0.9 }}
                    aria-pressed={on}
                    onClick={() => setSlot(i, { days: on ? s.days.filter((x) => x !== d) : [...s.days, d] })}
                    className={`h-12 min-w-14 rounded-2xl px-3 text-sm font-bold transition-colors ${on ? "bg-ink text-white" : "bg-white hover:bg-app"}`}
                  >
                    {DAY_LABEL[d]}
                  </motion.button>
                );
              })}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start time" type="time" value={s.time} onChange={(e) => setSlot(i, { time: e.target.value })} prefix={<span className="text-xs">IST</span>} />
            <SelectField label="Duration" options={["45", "60", "75", "90", "120"]} value={String(s.mins)} onChange={(e) => setSlot(i, { mins: Number(e.target.value) })} />
          </div>
        </Panel>
      ))}
      {error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" onClick={() => set({ slots: [...f.slots, { days: [6], time: "11:00", mins: 60 }] })}>
          <PlusIcon width={16} height={16} /> Add another slot
        </Button>
        <span className="text-sm font-bold text-muted">{count} classes so far</span>
      </div>
    </div>
  );
}

function PreviewStep({ classes, removed, today, onRemove, onMove }: { classes: ClassDate[]; removed: string[]; today: string; onRemove: (k: string) => void; onMove: (k: string, d: string) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const flagged = classes.filter((c) => !removed.includes(c.key) && (c.clash || c.holiday)).length;
  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-extrabold">Every class, with topics from your syllabus</h2>
        {flagged > 0 && <Chip tone="danger">{flagged} to check</Chip>}
      </div>
      <ol className="mt-3 max-h-[60vh] space-y-1.5 overflow-y-auto pr-1">
        {classes.map((c, i) => {
          const off = removed.includes(c.key);
          return (
            <motion.li key={c.key} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 20) * 0.02 }} className={`rounded-2xl p-2.5 text-sm ${off ? "bg-white/40" : c.clash ? "bg-danger/10" : c.holiday ? "bg-butter/40" : "bg-white"}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-8 shrink-0 font-extrabold text-muted">#{i + 1}</span>
                <span className={`w-28 shrink-0 font-bold ${off ? "line-through" : ""}`}>
                  <CalendarIcon width={13} height={13} className="mr-1 inline" />
                  {nice(c.iso)}
                </span>
                <span className="w-12 shrink-0 text-muted">{c.time}</span>
                <span className={`min-w-0 flex-1 truncate ${off ? "text-muted line-through" : ""}`}>{c.topic}</span>
                <span className="flex gap-1">
                  <button onClick={() => setEditing(editing === c.key ? null : c.key)} disabled={off} className="min-h-10 rounded-pill px-3 text-xs font-bold hover:bg-ink/5 disabled:opacity-40">
                    Move
                  </button>
                  <button onClick={() => onRemove(c.key)} className="min-h-10 rounded-pill px-3 text-xs font-bold hover:bg-ink/5">
                    {off ? "Restore" : "Remove"}
                  </button>
                </span>
              </div>
              {!off && (c.clash || c.holiday) && (
                <p className={`ml-10 mt-1 text-xs font-semibold ${c.clash ? "text-danger" : "text-ink/75"}`}>{c.clash ? `Clashes with ${c.clash}` : `${c.holiday}: many students may be away`}</p>
              )}
              <AnimatePresence>
                {editing === c.key && (
                  <motion.label initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="ml-10 mt-2 flex items-center gap-2 overflow-hidden text-xs font-semibold">
                    Move to
                    <input
                      type="date"
                      min={today}
                      defaultValue={c.iso}
                      onChange={(e) => {
                        if (e.target.value) {
                          onMove(c.key, e.target.value);
                          setEditing(null);
                        }
                      }}
                      className="h-10 rounded-xl border-[1.5px] border-line bg-white px-2 outline-none focus:border-brand"
                    />
                  </motion.label>
                )}
              </AnimatePresence>
            </motion.li>
          );
        })}
      </ol>
    </Panel>
  );
}
