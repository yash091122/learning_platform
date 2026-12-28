"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { at, clock, courseById, fmtDateTime, isCorrect, PAST_ANSWERS, score, shortCourse, testState, tests, totalMarks, untilText, type Answers, type Question, type TestItem, type TestState } from "@/lib/student";
import { useNow, useStored } from "@/lib/use-now";
import { ArrowLeft, CheckIcon, ChevronDown, CloseIcon, MinusIcon, StarIcon } from "../icons";
import { Button, ButtonLink, Dialog, EmptyState, useToast } from "../kit";
import { burstConfetti, RollingDigits } from "../motion";
import { artOf } from "../site/course-tile";
import { bigWord, Column, Columns, Heading, HomeHero, RISE, stagger } from "../home-kit";
import { Poster } from "./course-poster";
import { Bar, PillTabs } from "./kit";
import { CourseDot } from "./rows";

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
        <div className="@container mt-6">
          <div className="grid gap-5 @lg:grid-cols-2">
            <div className="skeleton h-80 rounded-card" />
            <div className="skeleton h-80 rounded-card" />
          </div>
        </div>
      ) : list.length ? (
        <div className="@container mt-6">
          <ul className="grid grid-cols-1 gap-5 @lg:grid-cols-2">
            <AnimatePresence mode="popLayout">
              {list.map((t, i) => (
                <motion.li
                  key={t.id}
                  initial={{ opacity: 0, y: 64, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 150, damping: 20, delay: 0.1 + i * 0.08 } }}
                  exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
                  className={i === 0 && list.length % 2 ? "@lg:col-span-2" : ""}
                >
                  <TestPoster t={t} now={now} state={stateOf(t)} left={t.attempts - t.attemptsUsed - (done[t.id] ? 1 : 0)} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      ) : (
        <div className="mt-6">
          <EmptyState
            title={{ Live: "No test open right now", Upcoming: "No tests scheduled", Finished: "No finished tests yet" }[tab]}
            body={{ Live: "When a test window opens, a Start button appears here.", Upcoming: "Your tutors will schedule tests as the course goes on.", Finished: "Results and reviews of your past tests show here." }[tab]}
          />
        </div>
      )}
    </div>
  );
}

const size = (t: TestItem) => `${t.questions.length} questions, ${totalMarks(t)} marks`;

function TestPoster({ t, now, state, left }: { t: TestItem; now: number; state: TestState; left: number }) {
  const opens = at(now, t.opensDay, t.opensAt);
  const closes = at(now, t.closesDay, t.closesAt);
  const href = { live: `/dashboard/tests/${t.id}`, upcoming: undefined, finished: `/dashboard/tests/${t.id}/result` }[state];
  return (
    <Poster
      course={courseById(t.courseId)!}
      href={href}
      title={t.title}
      sub={shortCourse(t.courseId)}
      foot={{ live: "Start test", upcoming: `Opens ${untilText(opens - now)}`, finished: "View result" }[state]}
      detail={
        <>
          <b className="block font-semibold">{t.durationMin} min</b>
          {size(t)}
          {state !== "finished" && left > 1 && `, ${left} attempts`}
          <span className="mt-2 block">
            {{ live: `Open until ${fmtDateTime(closes)}`, upcoming: `Opens ${fmtDateTime(opens)}, closes ${fmtDateTime(closes)}`, finished: `Closed ${fmtDateTime(closes)}` }[state]}
          </span>
        </>
      }
    />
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
  const [dir, setDir] = useState(1);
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
    setDir(n > i ? 1 : -1);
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
      <>
        <HomeHero
          as="h1"
          eyebrow={<CourseDot id={t.courseId} />}
          title={t.title}
          word={bigWord(`${t.durationMin} min`)}
          art={artOf(courseById(t.courseId)!)}
          actions={
            <Button
              size="lg"
              className="min-w-44"
              arrow={!blocked}
              disabled={blocked}
              onClick={() => {
                const start = Date.now();
                setAttempt({ answers: {}, flagged: [], visited: [t.questions[0].id], startedAt: start, endsAt: start + t.durationMin * 60_000, switches: 0 });
                setI(0);
              }}
            >
              {state === "upcoming" ? "Not open yet" : state === "finished" ? "Window closed" : "Start test"}
            </Button>
          }
        >
          {t.durationMin} minutes · {size(t)}
          <br />
          Attempts left: {t.attempts - used} of {t.attempts}
        </HomeHero>
        <section aria-labelledby="before" className="mt-8 lg:mt-4">
          <Heading id="before">Before you start</Heading>
          <Columns cols={4}>
            {[
              ["The clock", `The timer starts when you press Start and keeps running if you close the tab. It submits on its own at ${t.durationMin}:00.`],
              ["Marks", t.negative ? `Wrong answers lose ${t.negative} marks. Skipped ones lose nothing.` : "No negative marking. Try every question."],
              ["Saving", "Answers save automatically every few seconds. If your connection drops, open the test again to carry on."],
              ["This tab", "Leaving this tab is recorded and shared with your tutor."],
            ].map(([h, body]) => (
              <Column key={h}>
                <h3 className="font-sans! text-lg font-semibold! tracking-tight!">{h}</h3>
                <p className="mt-1.5 text-[15px] text-muted">{body}</p>
              </Column>
            ))}
          </Columns>
        </section>
      </>
    );
  }

  /* ── during ── */
  const ans = attempt.answers[q.id];
  const answered = (id: string) => {
    const v = attempt.answers[id];
    return v !== undefined && v !== "" && !(Array.isArray(v) && !v.length);
  };
  const urgent = left < 60_000;
  const flagged = attempt.flagged.includes(q.id);
  const last = i === t.questions.length - 1;
  const quiet = "inline-flex min-h-11 items-center gap-2 rounded-pill px-4 text-sm font-semibold transition-colors hover:bg-white disabled:opacity-40";

  return (
    <div>
      <div className="sticky top-2 z-30 flex items-center gap-2 rounded-pill bg-white/85 py-1.5 pl-5 pr-5 shadow-soft backdrop-blur-xl">
        <h1 className="min-w-0 flex-1 truncate font-sans! text-[15px] font-semibold! tracking-normal!">{t.title}</h1>
        <span className="hidden text-sm text-muted sm:inline">{savedAt ? "Saved" : "Saving…"}</span>
        <button onClick={() => setConfirm(true)} className={`${quiet} text-muted hover:text-ink`}>
          Submit<span className="sr-only"> test</span>
        </button>
        <span className={`font-head text-2xl font-extrabold tracking-tight transition-colors ${urgent ? "animate-pulse text-danger" : ""}`} role="timer" aria-label={`${clock(left / 1000)} left`}>
          <RollingDigits value={clock(left / 1000)} />
        </span>
      </div>

      {/* the way through: a line for each question, dark once it is answered */}
      <ol aria-label="Questions" className="mt-5 flex flex-wrap gap-x-1.5 gap-y-1 sm:gap-x-2.5">
        {t.questions.map((x, k) => {
          const done = answered(x.id);
          const mark = attempt.flagged.includes(x.id);
          return (
            <li key={x.id} className="min-w-8 flex-1">
              <button
                onClick={() => go(k)}
                aria-label={`Question ${k + 1}: ${done ? "answered" : attempt.visited.includes(x.id) ? "not answered" : "not visited"}${mark ? ", flagged" : ""}`}
                aria-current={k === i ? "step" : undefined}
                className={`group relative flex h-13 w-full flex-col items-center justify-end gap-1.5 pb-1 font-semibold transition-colors ${k === i || done ? "text-ink" : "text-muted hover:text-ink"}`}
              >
                <span className="flex items-center gap-1 text-sm leading-none">
                  {k + 1}
                  {mark && <StarIcon width={13} height={13} className="text-warning" />}
                </span>
                <span className="relative h-1.5 w-full overflow-hidden rounded-pill bg-ink/10">
                  <span className={`absolute inset-0 origin-left rounded-pill bg-ink transition-transform duration-500 ease-out-soft ${done ? "scale-x-100" : "scale-x-0"}`} />
                </span>
                {k === i && <motion.span layoutId="question-on" className="absolute inset-x-0 -bottom-1.5 mx-auto h-1.5 w-1.5 rounded-full bg-brand" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
              </button>
            </li>
          );
        })}
      </ol>

      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.section
          key={q.id}
          custom={dir}
          variants={{
            from: (d: number) => ({ opacity: 0, x: d * 60 }),
            on: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 220, damping: 26 } },
            to: (d: number) => ({ opacity: 0, x: d * -40, transition: { duration: 0.14 } }),
          }}
          initial="from"
          animate="on"
          exit="to"
          aria-labelledby="q-text"
          className="grid gap-x-14 gap-y-5 py-6 sm:gap-y-7 sm:py-9 lg:min-h-[min(52dvh,480px)] lg:grid-cols-2 lg:items-center lg:py-10"
        >
          <div className="min-w-0">
            <p className="font-semibold text-muted">
              {q.kind === "single" ? "One answer" : q.kind === "multi" ? "Pick all that apply" : "Type a number"} · {q.marks} marks
            </p>
            <h2 id="q-text" className="mt-3 text-[clamp(1.6rem,1.2rem+1.6vw,2.6rem)] leading-tight [overflow-wrap:anywhere]">
              <span className="sr-only">
                Question {i + 1} of {t.questions.length}:{" "}
              </span>
              {q.text}
            </h2>
          </div>
          {q.kind === "numeric" ? (
            <label className="block">
              <span className="sr-only">Your answer</span>
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                autoFocus
                value={(ans as string) ?? ""}
                onChange={(e) => update({ answers: { ...attempt.answers, [q.id]: e.target.value.replace(/[^\d.-]/g, "") } })}
                placeholder="0"
                className="w-full rounded-none border-b-2 border-ink/15 bg-transparent pb-3 font-head text-6xl font-extrabold tracking-tight shadow-none! outline-none! transition-colors placeholder:text-ink/15 focus:border-brand sm:text-7xl"
              />
            </label>
          ) : (
            <ul role={q.kind === "single" ? "radiogroup" : "group"} aria-labelledby="q-text">
              {q.options.map((o, k) => {
                const on = q.kind === "single" ? ans === k : Array.isArray(ans) && ans.includes(k);
                return (
                  <li key={k} role="presentation" className="border-t border-ink/10 py-1 first:border-0">
                    <button
                      role={q.kind === "single" ? "radio" : "checkbox"}
                      aria-checked={on}
                      onClick={() => {
                        const next = q.kind === "single" ? k : on ? (ans as number[]).filter((x) => x !== k) : [...((ans as number[]) ?? []), k];
                        update({ answers: { ...attempt.answers, [q.id]: next } });
                      }}
                      className={`group relative flex min-h-16 w-full items-center gap-5 rounded-[24px] px-5 py-3 text-left text-lg font-semibold leading-snug transition-colors duration-300 ${on ? "text-white" : "hover:bg-white/70"}`}
                    >
                      {/* one answer: the dark pill slides to it; several: each has its own */}
                      <AnimatePresence initial={false}>
                        {on && (
                          <motion.span
                            aria-hidden
                            layoutId={q.kind === "single" ? `pick-${q.id}` : undefined}
                            initial={q.kind === "single" ? false : { opacity: 0, scale: 0.94 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, transition: { duration: 0.15 } }}
                            className="absolute inset-0 rounded-[24px] bg-ink shadow-soft"
                            transition={{ type: "spring", stiffness: 380, damping: 32 }}
                          />
                        )}
                      </AnimatePresence>
                      <span aria-hidden className={`relative w-6 shrink-0 font-head text-2xl font-extrabold transition-[color,transform] duration-300 group-hover:translate-x-1 ${on ? "text-white" : "text-brand"}`}>
                        {String.fromCharCode(65 + k)}
                      </span>
                      <span className="relative min-w-0 flex-1">{o}</span>
                      {on && <CheckIcon width={20} height={20} strokeWidth={3} className="relative shrink-0" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </motion.section>
      </AnimatePresence>

      <div className="flex flex-col-reverse justify-between gap-3 border-t border-ink/10 pt-4 sm:flex-row sm:items-center sm:pt-5">
        <div className="-ml-4 flex">
          <button onClick={() => update({ flagged: flagged ? attempt.flagged.filter((x) => x !== q.id) : [...attempt.flagged, q.id] })} aria-pressed={flagged} className={quiet}>
            <StarIcon width={17} height={17} className={flagged ? "text-warning" : "text-muted"} /> {flagged ? "Flagged" : "Flag for review"}
          </button>
          <button
            onClick={() => {
              const rest = { ...attempt.answers };
              delete rest[q.id];
              update({ answers: rest });
            }}
            disabled={!answered(q.id)}
            className={`${quiet} text-muted`}
          >
            Clear answer
          </button>
        </div>
        <div className="flex justify-between gap-3">
          <Button variant="ghost" disabled={i === 0} onClick={() => go(i - 1)}>
            <ArrowLeft width={16} height={16} /> Previous
          </Button>
          {last ? (
            <Button onClick={() => setConfirm(true)}>Finish test</Button>
          ) : (
            <Button variant="dark" arrow onClick={() => go(i + 1)}>
              Next
            </Button>
          )}
        </div>
      </div>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Submit your test?">
        <dl className="grid grid-cols-3 gap-4">
          {[
            [t.questions.filter((x) => answered(x.id)).length, "answered"],
            [t.questions.filter((x) => !answered(x.id)).length, "unanswered"],
            [attempt.flagged.length, "flagged"],
          ].map(([v, l]) => (
            <div key={l} className="flex flex-col-reverse">
              <dt className="text-sm text-muted">{l}</dt>
              <dd className="font-head text-4xl font-extrabold tracking-tight">{v}</dd>
            </div>
          ))}
        </dl>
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
  const got = r.got % 1 ? r.got.toFixed(1) : `${r.got}`;
  const stats = [
    [`${Math.round((r.right / Math.max(1, r.right + r.wrong)) * 100)}%`, "Accuracy"],
    [clock(secs), "Time taken"],
    [`#${rank}`, "Rank in batch"],
    [`${percentile}`, "Percentile"],
  ];

  return (
    <div ref={ref}>
      <HomeHero
        as="h1"
        eyebrow={<CourseDot id={t.courseId} />}
        title={t.title}
        word={bigWord(`${got}/${total}`)}
        art={pct >= 0.7 ? "trophy" : artOf(courseById(t.courseId)!)}
        actions={
          t.retake &&
          used < t.attempts && (
            <ButtonLink href={`/dashboard/tests/${t.id}`} size="lg" arrow>
              Retake ({t.attempts - used} left)
            </ButtonLink>
          )
        }
      >
        {pct >= 0.8 ? "Brilliant work!" : pct >= 0.5 ? "Solid attempt. A little more practice on the weak topics." : "Good start. Review the answers below and try again."}
        <span className="mt-1 block text-base">
          <span className="sr-only">
            {got} of {total} marks.{" "}
          </span>
          {r.right} right · {r.wrong} wrong · {r.skipped} skipped{t.negative ? ` · −${t.negative} per wrong answer` : ""}
        </span>
      </HomeHero>

      <section aria-label="Your numbers" className="mt-8 lg:mt-4">
        <motion.dl variants={stagger(0.3)} initial="hidden" animate="show" className="grid grid-cols-2 gap-x-6 lg:grid-cols-4">
          {stats.map(([v, l]) => (
            <motion.div key={l} variants={RISE} className="flex flex-col-reverse justify-end border-t border-ink/10 py-5">
              <dt className="mt-1 text-[15px] text-muted">{l}</dt>
              <dd className="font-head text-3xl font-extrabold tracking-tight sm:text-4xl">{v}</dd>
            </motion.div>
          ))}
        </motion.dl>
      </section>

      <div className="mt-10 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <section aria-labelledby="topics">
          <Heading id="topics">By topic</Heading>
          <ul className="mt-3">
            {topics.map(([name, v]) => {
              const share = v.got / v.of;
              const [word, tone, color] = share >= 0.75 ? (["Strong", "mint", "text-success"] as const) : share >= 0.5 ? (["Okay", "ink", "text-muted"] as const) : (["Work on this", "danger", "text-danger"] as const);
              return (
                <li key={name} className="border-t border-ink/10 py-5">
                  <p className="flex items-baseline justify-between gap-3">
                    <span className="text-[17px] font-semibold">{name}</span>
                    <span className={`text-sm font-semibold ${color}`}>{word}</span>
                  </p>
                  <Bar value={share} tone={tone} className="mt-3" label={`${name} ${Math.round(share * 100)}%`} />
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="review">
          <Heading id="review">Question review</Heading>
          {t.showAnswers ? (
            <ol className="mt-3">
              {t.questions.map((q) => (
                <Reviewed key={q.id} q={q} answer={answers?.[q.id]} />
              ))}
            </ol>
          ) : (
            <p className="mt-3 border-t border-ink/10 pt-5 text-[17px] text-muted">Your tutor will share the answers after the test window closes for everyone.</p>
          )}
        </section>
      </div>
    </div>
  );
}

/* One question afterwards. What went wrong is open, what went right opens on a press. */
function Reviewed({ q, answer }: { q: Question; answer: Answers[string] }) {
  const ok = isCorrect(q, answer);
  const [open, setOpen] = useState(!ok);
  const id = useId();
  const show = (v: unknown) =>
    v === undefined || v === "" || (Array.isArray(v) && !v.length) ? "Skipped" : q.kind === "numeric" ? String(v) : q.kind === "single" ? q.options[v as number] : (v as number[]).map((x) => q.options[x]).join(", ");
  const [label, color, Mark] = ok ? (["Right", "text-success", CheckIcon] as const) : ok === false ? (["Wrong", "text-danger", CloseIcon] as const) : (["Skipped", "text-muted", MinusIcon] as const);
  return (
    <li className="border-t border-ink/10">
      <h3 className="font-sans! tracking-normal!">
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="group flex min-h-16 w-full items-center gap-4 py-4 text-left text-[17px] font-semibold leading-snug">
          <Mark width={20} height={20} strokeWidth={3} className={`shrink-0 ${color}`} />
          <span className="sr-only">{label}: </span>
          <span className="min-w-0 flex-1">{q.text}</span>
          <ChevronDown width={18} height={18} className={`shrink-0 text-muted transition-transform duration-300 group-hover:text-ink ${open ? "rotate-180" : ""}`} />
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div id={id} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 32 }} className="overflow-hidden">
            <div className="space-y-1 pb-6 pl-9 text-[15px]">
              <p>
                <span className="text-muted">Your answer: </span>
                <span className={`font-semibold ${color}`}>{show(answer)}</span>
              </p>
              {!ok && (
                <p>
                  <span className="text-muted">Correct: </span>
                  <span className="font-semibold">{show(q.answer)}</span>
                </p>
              )}
              <p className="pt-1 text-muted">{q.explain}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
