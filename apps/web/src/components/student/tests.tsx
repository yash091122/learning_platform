"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { at, clock, courseTone, fmtDateTime, isCorrect, PAST_ANSWERS, score, testState, tests, totalMarks, untilText, type Answers, type TestItem, type TestState } from "@/lib/student";
import { useNow, useStored } from "@/lib/use-now";
import { ArrowLeft, ArrowRight, CheckIcon, ChecklistIcon, ClockIcon, CloseIcon, StarIcon } from "../icons";
import { Button, ButtonLink, Dialog, EmptyState, useToast } from "../kit";
import { burstConfetti, RollingDigits } from "../motion";
import { Bar, Chip, CourseTag, itemVariants, listVariants, Panel, PillTabs } from "./kit";

/* One saved attempt per test (the API stores attempts and the server timer) */
export type Attempt = { answers: Answers; flagged: string[]; visited: string[]; startedAt: number; endsAt: number; submittedAt?: number; switches: number };
export const useAttempt = (id: string) => useStored<Attempt | null>(`test-${id}`, null);

function attemptsUsed(t: TestItem, a: Attempt | null) {
  return t.attemptsUsed + (a?.submittedAt ? 1 : 0);
}

/* ═════════ S-11 list ═════════ */
const TABS = ["Live", "Upcoming", "Finished"] as const;
type Tab = (typeof TABS)[number];
const TAB_STATE: Record<Tab, TestState> = { Live: "live", Upcoming: "upcoming", Finished: "finished" };

export function TestList({ courseId }: { courseId?: string }) {
  const now = useNow(30_000);
  const [tab, setTab] = useState<Tab>("Live");
  const [done] = useStored<Record<string, boolean>>("tests-done", {});
  const mine = tests.filter((t) => !courseId || t.courseId === courseId);
  const stateOf = (t: TestItem): TestState => (done[t.id] && t.attemptsUsed + 1 >= t.attempts ? "finished" : testState(t, now));
  const list = now ? mine.filter((t) => stateOf(t) === TAB_STATE[tab]) : [];
  const counts = now ? (Object.fromEntries(TABS.map((x) => [x, mine.filter((t) => stateOf(t) === TAB_STATE[x]).length])) as Record<Tab, number>) : undefined;

  return (
    <div>
      <PillTabs tabs={TABS} value={tab} onChange={setTab} label="Test status" counts={counts} />
      {!now ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="skeleton h-48 rounded-card" />
          <div className="skeleton h-48 rounded-card" />
        </div>
      ) : list.length ? (
        <motion.ul key={tab} variants={listVariants} initial="hidden" animate="show" className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {list.map((t) => (
            <motion.li key={t.id} variants={itemVariants}>
              <TestCard t={t} now={now} state={stateOf(t)} used={t.attemptsUsed + (done[t.id] ? 1 : 0)} />
            </motion.li>
          ))}
        </motion.ul>
      ) : (
        <div className="mt-4">
          <EmptyState
            title={{ Live: "No test open right now", Upcoming: "No tests scheduled", Finished: "No finished tests yet" }[tab]}
            body={{ Live: "When a test window opens, a Start button appears here.", Upcoming: "Your tutors will schedule tests as the course goes on.", Finished: "Results and reviews of your past tests show here." }[tab]}
          />
        </div>
      )}
    </div>
  );
}

function TestCard({ t, now, state, used }: { t: TestItem; now: number; state: TestState; used: number }) {
  const opens = at(now, t.opensDay, t.opensAt);
  const closes = at(now, t.closesDay, t.closesAt);
  const left = t.attempts - used;
  const live = state === "live";
  return (
    <article className={`relative flex h-full flex-col overflow-hidden rounded-card border-[1.5px] p-5 sm:p-6 ${live ? "border-ink bg-ink text-white" : "border-white bg-white/80 backdrop-blur"}`}>
      {live && <span aria-hidden className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand/30 blur-3xl" />}
      <div className="relative flex items-start justify-between gap-3">
        <span className={`grid h-12 w-12 place-items-center rounded-2xl ${live ? "bg-brand text-ink" : "bg-violet-soft text-violet-deep"}`}>
          <ChecklistIcon width={22} height={22} />
        </span>
        {live ? (
          <Chip tone="brand" className="!bg-live !text-white">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> Open now
          </Chip>
        ) : state === "upcoming" ? (
          <Chip tone="violet">Opens {untilText(opens - now)}</Chip>
        ) : (
          <Chip tone="muted">Closed</Chip>
        )}
      </div>
      <h3 className="relative mt-4 text-lg font-extrabold leading-snug">{t.title}</h3>
      <div className={`relative mt-1 ${live ? "[&_span]:text-white/70" : ""}`}>
        <CourseTag id={t.courseId} tone={courseTone(t.courseId)} />
      </div>
      <dl className={`relative mt-4 grid grid-cols-4 gap-2 text-center ${live ? "" : ""}`}>
        {[
          [t.durationMin, "min"],
          [t.questions.length, "questions"],
          [totalMarks(t), "marks"],
          [Math.max(0, left), left === 1 ? "attempt" : "attempts"],
        ].map(([v, l]) => (
          <div key={l as string} className={`rounded-2xl px-1 py-2 ${live ? "bg-white/[0.07]" : "bg-app"}`}>
            <dd className="text-lg font-extrabold">{v}</dd>
            <dt className={`text-[10px] font-semibold ${live ? "text-white/55" : "text-muted"}`}>{l}</dt>
          </div>
        ))}
      </dl>
      <p className={`relative mt-3 text-xs ${live ? "text-white/60" : "text-muted"}`}>
        Window: {fmtDateTime(opens)} to {fmtDateTime(closes)}
      </p>
      <div className="relative mt-auto pt-5">
        {live ? (
          <ButtonLink href={`/dashboard/tests/${t.id}`} arrow className="w-full">
            Start test
          </ButtonLink>
        ) : state === "upcoming" ? (
          <button disabled className="min-h-12 w-full cursor-not-allowed rounded-pill bg-ink/5 font-bold text-muted">
            Start opens {untilText(opens - now)}
          </button>
        ) : (
          <ButtonLink href={`/dashboard/tests/${t.id}/result`} variant="dark" className="w-full">
            View result
          </ButtonLink>
        )}
      </div>
    </article>
  );
}

/* ═════════ S-12 taking a test ═════════ */
export function TakeTest({ t }: { t: TestItem }) {
  const router = useRouter();
  const toast = useToast();
  const now = useNow(1000);
  const [attempt, setAttempt] = useAttempt(t.id);
  const [, setDone] = useStored<Record<string, boolean>>("tests-done", {});
  const [i, setI] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [savedAt, setSavedAt] = useState(0);
  const latest = useRef(attempt);
  useEffect(() => {
    latest.current = attempt;
  });

  const state = now ? testState(t, now) : "live";
  const used = attemptsUsed(t, attempt);
  const running = attempt && !attempt.submittedAt;
  const left = running && now ? attempt.endsAt - now : 0;

  const finish = useCallback(
    (auto = false) => {
      const a = latest.current;
      if (!a || a.submittedAt) return;
      setAttempt({ ...a, submittedAt: Date.now() });
      setDone((d) => ({ ...d, [t.id]: true }));
      toast({ tone: auto ? "info" : "success", text: auto ? "Time is up. Your answers were submitted." : "Test submitted" });
      router.push(`/dashboard/tests/${t.id}/result`);
    },
    [router, setAttempt, setDone, t.id, toast],
  );

  // auto-submit when time ends (the server also closes the attempt)
  useEffect(() => {
    if (running && now && left <= 0) {
      const tm = setTimeout(() => finish(true), 0);
      return () => clearTimeout(tm);
    }
  }, [running, now, left, finish]);

  // tab-switch warnings are logged with the attempt
  useEffect(() => {
    if (!running) return;
    const onVis = () => {
      if (document.visibilityState === "hidden" && latest.current) {
        setAttempt({ ...latest.current, switches: latest.current.switches + 1 });
        toast({ tone: "error", text: "You left the test tab. This is recorded." });
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [running, setAttempt, toast]);

  // autosave indicator every few seconds
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSavedAt(Date.now()), 5000);
    return () => clearInterval(id);
  }, [running]);

  const q = t.questions[i];
  const update = (patch: Partial<Attempt>) => attempt && setAttempt({ ...attempt, ...patch });
  const go = (n: number) => {
    setI(n);
    if (attempt && !attempt.visited.includes(t.questions[n].id)) update({ visited: [...attempt.visited, t.questions[n].id] });
  };

  /* ── before ── */
  if (!running) {
    if (attempt?.submittedAt && used >= t.attempts)
      return (
        <EmptyState title="You have used every attempt" body="See how you did and review the answers." action={<ButtonLink href={`/dashboard/tests/${t.id}/result`}>View result</ButtonLink>} />
      );
    const blocked = state !== "live" || used >= t.attempts;
    return (
      <div className="mx-auto max-w-2xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-card bg-ink p-6 text-white sm:p-8">
          <span aria-hidden className="absolute -right-14 -top-14 h-48 w-48 rounded-full bg-violet/30 blur-3xl" />
          <CourseTag id={t.courseId} tone={courseTone(t.courseId)} />
          <h1 className="relative mt-2 text-[clamp(1.6rem,1.2rem+1.6vw,2.4rem)] font-extrabold leading-tight tracking-tight">{t.title}</h1>
          <div className="relative mt-5 grid grid-cols-3 gap-2 text-center">
            {[
              [`${t.durationMin}`, "minutes"],
              [`${t.questions.length}`, "questions"],
              [`${totalMarks(t)}`, "marks"],
            ].map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-white/[0.07] py-3">
                <p className="text-2xl font-extrabold">{v}</p>
                <p className="text-[11px] text-white/55">{l}</p>
              </div>
            ))}
          </div>
        </motion.div>
        <Panel className="mt-4">
          <h2 className="text-lg font-extrabold">Before you start</h2>
          <ul className="mt-3 space-y-2.5 text-[15px]">
            {[
              `The timer starts when you press Start and keeps running if you close the tab. It submits on its own at ${t.durationMin}:00.`,
              t.negative ? `Wrong answers lose ${t.negative} marks. Skipped ones lose nothing.` : "No negative marking. Try every question.",
              "Answers save automatically every few seconds. If your connection drops, open the test again to carry on.",
              "Leaving this tab is recorded and shared with your tutor.",
              `Attempts left: ${t.attempts - used} of ${t.attempts}.`,
            ].map((r) => (
              <li key={r} className="flex gap-3">
                <CheckIcon width={16} height={16} strokeWidth={3} className="mt-1 shrink-0 text-success" /> {r}
              </li>
            ))}
          </ul>
          <Button
            size="lg"
            className="mt-6 w-full"
            arrow
            disabled={blocked}
            onClick={() => {
              const start = Date.now();
              setAttempt({ answers: {}, flagged: [], visited: [t.questions[0].id], startedAt: start, endsAt: start + t.durationMin * 60_000, switches: 0 });
              setI(0);
            }}
          >
            {state === "upcoming" ? "Not open yet" : state === "finished" ? "Window closed" : "Start test"}
          </Button>
        </Panel>
      </div>
    );
  }

  /* ── during ── */
  const ans = attempt.answers[q.id];
  const answered = (id: string) => {
    const v = attempt.answers[id];
    return v !== undefined && v !== "" && !(Array.isArray(v) && !v.length);
  };
  const urgent = left < 60_000;

  return (
    <div>
      {/* sticky timer */}
      <div className="sticky top-2 z-30 -mx-1 mb-4 flex items-center gap-3 rounded-pill border-[1.5px] border-white bg-white/85 p-1.5 pl-4 shadow-soft backdrop-blur-xl">
        <p className="min-w-0 flex-1 truncate text-sm font-bold">{t.title}</p>
        <span className="hidden text-xs text-muted sm:inline">{savedAt ? "Saved" : "Saving…"}</span>
        <span className={`inline-flex min-h-10 items-center gap-2 rounded-pill px-4 font-extrabold tabular-nums ${urgent ? "animate-pulse bg-danger text-white" : "bg-ink text-white"}`} role="timer" aria-label={`${clock(left / 1000)} left`}>
          <ClockIcon width={16} height={16} />
          <RollingDigits value={clock(left / 1000)} />
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <AnimatePresence mode="wait">
          <motion.section key={q.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ type: "spring", stiffness: 300, damping: 30 }} aria-labelledby="q-text">
            <Panel>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-muted">
                  Question {i + 1} of {t.questions.length} · {q.marks} marks
                </p>
                <Chip tone="violet">{q.kind === "single" ? "One answer" : q.kind === "multi" ? "Pick all that apply" : "Type a number"}</Chip>
              </div>
              <h2 id="q-text" className="mt-3 text-xl font-extrabold leading-snug">
                {q.text}
              </h2>
              <div className="mt-5">
                {q.kind === "numeric" ? (
                  <label className="block max-w-xs">
                    <span className="sr-only">Your answer</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      autoFocus
                      value={(ans as string) ?? ""}
                      onChange={(e) => update({ answers: { ...attempt.answers, [q.id]: e.target.value.replace(/[^\d.-]/g, "") } })}
                      placeholder="Your answer"
                      className="h-14 w-full rounded-2xl border-[1.5px] border-line bg-white px-4 text-xl font-extrabold outline-none focus:border-brand focus:shadow-[0_0_0_4px_var(--color-brand-soft)]"
                    />
                  </label>
                ) : (
                  <ul role={q.kind === "single" ? "radiogroup" : "group"} aria-labelledby="q-text" className="space-y-2.5">
                    {q.options.map((o, k) => {
                      const on = q.kind === "single" ? ans === k : Array.isArray(ans) && ans.includes(k);
                      return (
                        <li key={k}>
                          <button
                            role={q.kind === "single" ? "radio" : "checkbox"}
                            aria-checked={on}
                            onClick={() => {
                              const next = q.kind === "single" ? k : on ? (ans as number[]).filter((x) => x !== k) : [...((ans as number[]) ?? []), k];
                              update({ answers: { ...attempt.answers, [q.id]: next } });
                            }}
                            className={`flex min-h-14 w-full items-center gap-3 rounded-[20px] border-[1.5px] p-2 pr-4 text-left font-semibold transition-colors ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/30"}`}
                          >
                            <span className={`grid h-10 w-10 shrink-0 place-items-center ${q.kind === "single" ? "rounded-full" : "rounded-xl"} text-sm font-extrabold ${on ? "bg-brand text-ink" : "bg-app"}`}>
                              {on ? <CheckIcon width={16} height={16} strokeWidth={3} /> : String.fromCharCode(65 + k)}
                            </span>
                            {o}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => update({ flagged: attempt.flagged.includes(q.id) ? attempt.flagged.filter((x) => x !== q.id) : [...attempt.flagged, q.id] })}
                  aria-pressed={attempt.flagged.includes(q.id)}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-pill border-[1.5px] px-4 text-sm font-bold ${attempt.flagged.includes(q.id) ? "border-butter bg-butter/60" : "border-line bg-white"}`}
                >
                  <StarIcon width={15} height={15} /> {attempt.flagged.includes(q.id) ? "Flagged" : "Flag for review"}
                </button>
                <button
                  onClick={() => {
                    const rest = { ...attempt.answers };
                    delete rest[q.id];
                    update({ answers: rest });
                  }}
                  disabled={!answered(q.id)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-pill px-4 text-sm font-bold text-muted hover:text-ink disabled:opacity-40"
                >
                  <CloseIcon width={15} height={15} /> Clear answer
                </button>
              </div>
            </Panel>
            <div className="mt-4 flex justify-between gap-3">
              <Button variant="ghost" disabled={i === 0} onClick={() => go(i - 1)}>
                <ArrowLeft width={16} height={16} /> Previous
              </Button>
              {i < t.questions.length - 1 ? (
                <Button variant="dark" onClick={() => go(i + 1)}>
                  Next <ArrowRight width={16} height={16} />
                </Button>
              ) : (
                <Button onClick={() => setConfirm(true)}>Finish test</Button>
              )}
            </div>
          </motion.section>
        </AnimatePresence>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <Panel>
            <p className="text-sm font-extrabold">Questions</p>
            <ol className="mt-3 grid grid-cols-6 gap-2 lg:grid-cols-5">
              {t.questions.map((x, k) => {
                const flagged = attempt.flagged.includes(x.id);
                const done = answered(x.id);
                const seen = attempt.visited.includes(x.id);
                return (
                  <li key={x.id}>
                    <button
                      onClick={() => go(k)}
                      aria-label={`Question ${k + 1}: ${done ? "answered" : seen ? "not answered" : "not visited"}${flagged ? ", flagged" : ""}`}
                      aria-current={k === i ? "step" : undefined}
                      className={`relative grid aspect-square w-full min-w-11 place-items-center rounded-2xl text-sm font-extrabold transition-transform hover:scale-105 ${
                        done ? "bg-ink text-white" : seen ? "border-[1.5px] border-ink/30 bg-white" : "bg-ink/5 text-muted"
                      } ${k === i ? "ring-2 ring-brand ring-offset-2 ring-offset-app" : ""}`}
                    >
                      {k + 1}
                      {flagged && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-butter" />}
                    </button>
                  </li>
                );
              })}
            </ol>
            <ul className="mt-4 space-y-1.5 text-xs text-muted">
              <li className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-ink" /> Answered
              </li>
              <li className="flex items-center gap-2">
                <span className="h-3 w-3 rounded border-[1.5px] border-ink/30 bg-white" /> Seen, not answered
              </li>
              <li className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-ink/10" /> Not visited
              </li>
              <li className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-butter" /> Flagged
              </li>
            </ul>
            <Button className="mt-4 w-full" onClick={() => setConfirm(true)}>
              Submit test
            </Button>
          </Panel>
        </aside>
      </div>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Submit your test?">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            [t.questions.filter((x) => answered(x.id)).length, "answered"],
            [attempt.flagged.length, "flagged"],
            [t.questions.filter((x) => !answered(x.id)).length, "unanswered"],
          ].map(([v, l]) => (
            <div key={l as string} className="rounded-2xl bg-white py-3">
              <p className="text-2xl font-extrabold">{v}</p>
              <p className="text-xs text-muted">{l}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted">You cannot change answers after this. Time left: {clock(left / 1000)}.</p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            Keep going
          </Button>
          <Button onClick={() => finish(false)}>Submit</Button>
        </div>
      </Dialog>
    </div>
  );
}

/* ═════════ S-13 result ═════════ */
export function TestResult({ t }: { t: TestItem }) {
  const [attempt] = useAttempt(t.id);
  const ref = useRef<HTMLDivElement>(null);
  const past = PAST_ANSWERS[t.id];
  const answers = attempt?.submittedAt ? attempt.answers : past?.answers;
  const secs = attempt?.submittedAt ? Math.round((attempt.submittedAt - attempt.startedAt) / 1000) : (past?.secs ?? 0);
  const r = useMemo(() => (answers ? score(t, answers) : null), [t, answers]);
  const total = totalMarks(t);
  const pct = r ? r.got / total : 0;
  const rank = Math.max(1, Math.round((1 - pct) * 38) + 1);
  const percentile = Math.round(((43 - rank) / 43) * 100);
  const used = attemptsUsed(t, attempt);

  useEffect(() => {
    if (!r || pct < 0.7) return;
    const tm = setTimeout(() => {
      const b = ref.current?.getBoundingClientRect();
      if (b) burstConfetti(b.left + b.width / 2, b.top + 80, 50);
    }, 900);
    return () => clearTimeout(tm);
  }, [r, pct]);

  if (!r) return <EmptyState title="No result yet" body="Take the test to see your score and a full review." action={<ButtonLink href={`/dashboard/tests/${t.id}`}>Go to test</ButtonLink>} />;

  const topics = Object.entries(r.byTopic).sort((a, b) => b[1].got / b[1].of - a[1].got / a[1].of);
  const stats = [
    { v: `${Math.round((r.right / Math.max(1, r.right + r.wrong)) * 100)}%`, l: "accuracy" },
    { v: clock(secs), l: "time taken" },
    { v: `#${rank}`, l: "rank in batch" },
    { v: `${percentile}`, l: "percentile" },
  ];

  return (
    <div ref={ref} className="space-y-5">
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-card bg-ink p-6 text-white sm:p-8">
        <span aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand/30 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="relative h-36 w-36 shrink-0">
            <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90" aria-hidden>
              <circle cx="72" cy="72" r="62" fill="none" strokeWidth="12" className="stroke-white/10" />
              <motion.circle cx="72" cy="72" r="62" fill="none" strokeWidth="12" strokeLinecap="round" className="stroke-brand" initial={{ pathLength: 0 }} animate={{ pathLength: pct }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1], delay: 0.2 }} />
            </svg>
            <span className="absolute inset-0 grid place-items-center text-center leading-none">
              <span>
                <span className="block text-4xl font-extrabold">{r.got % 1 ? r.got.toFixed(1) : r.got}</span>
                <span className="text-xs font-bold text-white/55">of {total}</span>
              </span>
            </span>
          </div>
          <div className="min-w-0">
            <CourseTag id={t.courseId} tone={courseTone(t.courseId)} />
            <h1 className="mt-1 text-[clamp(1.5rem,1.2rem+1.2vw,2.2rem)] font-extrabold leading-tight">{t.title}</h1>
            <p className="mt-1 text-white/70">
              {pct >= 0.8 ? "Brilliant work!" : pct >= 0.5 ? "Solid attempt. A little more practice on the weak topics." : "Good start. Review the answers below and try again."}
            </p>
            <p className="mt-2 text-xs text-white/50">
              {r.right} right · {r.wrong} wrong · {r.skipped} skipped{t.negative ? ` · −${t.negative} per wrong answer` : ""}
            </p>
          </div>
        </div>
        <dl className="relative mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stats.map((s, k) => (
            <motion.div key={s.l} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + k * 0.08 }} className="rounded-2xl bg-white/[0.07] px-4 py-3">
              <dd className="text-2xl font-extrabold tabular-nums">{s.v}</dd>
              <dt className="text-[11px] font-semibold text-white/55">{s.l}</dt>
            </motion.div>
          ))}
        </dl>
      </motion.section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Panel aria-labelledby="topics" className="lg:self-start">
          <h2 id="topics" className="text-lg font-extrabold">
            By topic
          </h2>
          <ul className="mt-4 space-y-4">
            {topics.map(([name, v]) => {
              const share = v.got / v.of;
              return (
                <li key={name}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">{name}</span>
                    <Chip tone={share >= 0.75 ? "mint" : share >= 0.5 ? "butter" : "danger"}>{share >= 0.75 ? "Strong" : share >= 0.5 ? "Okay" : "Work on this"}</Chip>
                  </div>
                  <Bar value={share} tone={share >= 0.75 ? "mint" : share >= 0.5 ? "brand" : "danger"} className="mt-2 !h-2" label={`${name} ${Math.round(share * 100)}%`} />
                </li>
              );
            })}
          </ul>
          {t.retake && used < t.attempts && (
            <ButtonLink href={`/dashboard/tests/${t.id}`} className="mt-6 w-full">
              Retake ({t.attempts - used} left)
            </ButtonLink>
          )}
        </Panel>

        <Panel aria-labelledby="review">
          <h2 id="review" className="text-lg font-extrabold">
            Question review
          </h2>
          {t.showAnswers ? (
            <ol className="mt-4 space-y-3">
              {t.questions.map((q, k) => {
                const a = answers?.[q.id];
                const ok = isCorrect(q, a);
                const show = (v: unknown) =>
                  v === undefined || v === "" ? "Skipped" : q.kind === "numeric" ? String(v) : q.kind === "single" ? q.options[v as number] : (v as number[]).map((x) => q.options[x]).join(", ");
                return (
                  <motion.li key={q.id} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="rounded-[22px] bg-white p-4">
                    <div className="flex items-start gap-3">
                      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold ${ok ? "bg-mint" : ok === false ? "bg-danger/15 text-danger" : "bg-ink/5 text-muted"}`}>
                        {ok ? <CheckIcon width={14} height={14} strokeWidth={3} /> : ok === false ? <CloseIcon width={14} height={14} /> : k + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">{q.text}</p>
                        <p className="mt-2 text-sm">
                          <span className="text-muted">Your answer: </span>
                          <span className={ok ? "font-semibold text-success" : ok === false ? "font-semibold text-danger" : "text-muted"}>{show(a)}</span>
                        </p>
                        {!ok && (
                          <p className="text-sm">
                            <span className="text-muted">Correct: </span>
                            <span className="font-semibold">{show(q.answer)}</span>
                          </p>
                        )}
                        <p className="mt-2 rounded-2xl bg-app px-3 py-2 text-sm text-ink/80">{q.explain}</p>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-muted">Your tutor will share the answers after the test window closes for everyone.</p>
          )}
        </Panel>
      </div>
      <p className="text-center text-sm">
        <Link href="/dashboard/tests" className="font-bold text-brand-deep underline underline-offset-2">
          Back to all tests
        </Link>
      </p>
    </div>
  );
}

