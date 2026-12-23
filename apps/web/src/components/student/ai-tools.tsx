"use client";

/* S-16 AI mock interview and S-17 AI resume review (P1).
   Real versions call the API (Claude, server side) with per-user monthly limits.
   Here questions and scoring are canned so the flow can be tried end to end. */

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNow, useStored } from "@/lib/use-now";
import { ArrowRight, CheckIcon, ClockIcon, FileIcon, SparkIcon, TargetIcon } from "../icons";
import { Button, Checkbox, EmptyState, SelectField } from "../kit";
import { burstConfetti, Counter } from "../motion";
import { Segmented } from "../ui";
import { Bar, Chip, Panel } from "./kit";
import { Uploader, uploadsDone, type UpFile } from "./uploader";

/* ═════════ S-16 mock interview ═════════ */
const MONTHLY_LIMIT = 5;
const ROLES = ["Software engineer", "Data analyst", "Frontend developer", "Backend developer", "Business analyst"];
const COMPANY = ["Product company", "Service company", "Startup"] as const;
const LEVELS = ["Easy", "Medium", "Hard"] as const;
const MODES = ["Technical", "HR"] as const;
const LENGTHS = ["10 min", "20 min", "30 min"] as const;

const BANK = {
  Technical: [
    ["Walk me through how a hash map works under the hood.", "What happens when two keys land in the same bucket?"],
    ["How would you find the middle of a linked list in one pass?", "Why does that work when the list has an even length?"],
    ["Tell me about a project where you used a database. How did you design the tables?", "How would it change if you had 100 times more users?"],
    ["What is the difference between a process and a thread?", "When would you pick processes over threads?"],
    ["How would you design a rate limiter for a login API?", "Where would you store the counters?"],
    ["Explain Big-O of binary search and why.", "Can binary search work on a linked list?"],
    ["How do you debug a bug that only happens in production?", "What would you log next time?"],
  ],
  HR: [
    ["Tell me about yourself.", "What is one thing about you that is not on your resume?"],
    ["Why do you want to join us?", "What would make you leave in the first year?"],
    ["Tell me about a time you disagreed with a teammate.", "What would you do differently now?"],
    ["What is your biggest weakness?", "What are you doing to improve it?"],
    ["Describe a failure and what you learned.", "How did it change the way you work?"],
    ["Where do you see yourself in three years?", "How does this role help you get there?"],
    ["Do you have any questions for us?", "Why is that question important to you?"],
  ],
};

type Turn = { from: "ai" | "me"; text: string };
type Report = { id: number; date: string; role: string; mode: string; overall: number; comm: number; depth: number; confidence: number; tips: string[]; sample: { q: string; a: string } };

function grade(turns: Turn[], mode: string, role: string): Report {
  const mine = turns.filter((t) => t.from === "me").map((t) => t.text);
  const words = mine.reduce((n, a) => n + a.split(/\s+/).filter(Boolean).length, 0) / Math.max(1, mine.length);
  const examples = mine.filter((a) => /\b(for example|when i|in my|we |project|i built|result)\b/i.test(a)).length;
  const comm = Math.min(95, Math.round(45 + words * 0.9));
  const depth = Math.min(95, Math.round(40 + examples * 12 + words * 0.4));
  const confidence = Math.min(95, Math.round(50 + (mine.filter((a) => !/\b(maybe|i think|not sure|sorry)\b/i.test(a)).length / Math.max(1, mine.length)) * 40));
  const overall = Math.round((comm + depth + confidence) / 3);
  return {
    id: Date.now(),
    date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    role,
    mode,
    overall,
    comm,
    depth,
    confidence,
    tips: [
      words < 40 ? "Your answers were short. Aim for 60 to 90 seconds each." : "Good answer length. Keep the structure tight.",
      examples < 2 ? "Back each answer with one real example from a project or internship." : "Nice use of real examples.",
      "Use the STAR shape: situation, task, action, result. End with the result in numbers.",
      mode === "Technical" ? "Say the brute-force idea first, then improve it. Interviewers love hearing the trade-off." : "Link your story to the role you are applying for.",
    ],
    sample: {
      q: turns.find((t) => t.from === "ai")?.text ?? "",
      a: mode === "Technical"
        ? "A hash map stores keys in an array of buckets. It hashes the key to pick a bucket, so lookups are O(1) on average. When two keys collide, they share the bucket using a list or a small tree. When the map gets too full, it doubles the array and rehashes, which keeps lookups fast."
        : "I am a final-year CSE student who enjoys building things people use. Last semester I built an attendance app for my college that 400 students now use daily. I am now looking for a role where I can ship product features with a strong team, which is why this role stood out to me.",
    },
  };
}

export function MockInterview() {
  const [history, setHistory] = useStored<Report[]>("interviews", []);
  const [used, setUsed] = useStored("interviews-used", 2);
  const [phase, setPhase] = useState<"setup" | "live" | "report">("setup");
  const [cfg, setCfg] = useState({ role: ROLES[0], company: COMPANY[0] as string, level: "Medium" as (typeof LEVELS)[number], mode: "Technical" as (typeof MODES)[number], length: "20 min" as (typeof LENGTHS)[number] });
  const [turns, setTurns] = useState<Turn[]>([]);
  const [qi, setQi] = useState(0);
  const [follow, setFollow] = useState(false);
  const [draft, setDraft] = useState("");
  const [endsAt, setEndsAt] = useState(0);
  const [report, setReport] = useState<Report | null>(null);
  const now = useNow(1000);
  const end = useRef<HTMLDivElement>(null);
  const count = { "10 min": 3, "20 min": 5, "30 min": 7 }[cfg.length];
  const bank = BANK[cfg.mode];
  const left = MONTHLY_LIMIT - used;

  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns]);

  const finish = () => {
    const r = grade(turns, cfg.mode, cfg.role);
    setReport(r);
    setHistory([r, ...history].slice(0, 10));
    setPhase("report");
  };

  useEffect(() => {
    if (phase === "live" && now && now > endsAt) {
      const t = setTimeout(finish, 0);
      return () => clearTimeout(t);
    }
  });

  const start = () => {
    setUsed(used + 1);
    setTurns([{ from: "ai", text: `Hi! I will be your interviewer for a ${cfg.level.toLowerCase()} ${cfg.mode.toLowerCase()} round for a ${cfg.role.toLowerCase()} role at a ${cfg.company.toLowerCase()}. Let us begin. ${bank[0][0]}` }]);
    setQi(0);
    setFollow(false);
    setEndsAt(Date.now() + parseInt(cfg.length) * 60_000);
    setPhase("live");
  };

  const answer = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    const mine: Turn = { from: "me", text: draft.trim() };
    setDraft("");
    const nextQ = !follow ? bank[qi][1] : qi + 1 < count ? bank[qi + 1][0] : null;
    setTurns((t) => [...t, mine]);
    if (!nextQ) {
      setTimeout(() => setTurns((t) => [...t, { from: "ai", text: "Thanks, that is all from me. Press End interview to see your report." }]), 700);
      return;
    }
    if (follow) setQi(qi + 1);
    setFollow(!follow);
    setTimeout(() => setTurns((t) => [...t, { from: "ai", text: nextQ }]), 800);
  };

  if (phase === "report" && report) return <InterviewReport r={report} onAgain={() => setPhase("setup")} />;

  if (phase === "live") {
    const remain = Math.max(0, endsAt - now);
    return (
      <div className="mx-auto max-w-3xl">
        <div className="sticky top-2 z-20 mb-4 flex items-center gap-3 rounded-pill border-[1.5px] border-white bg-white/85 p-1.5 pl-4 shadow-soft backdrop-blur-xl">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-live opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-live" />
          </span>
          <p className="min-w-0 flex-1 truncate text-sm font-bold">
            {cfg.mode} · {cfg.role}
          </p>
          <span className="inline-flex min-h-10 items-center gap-1.5 rounded-pill bg-ink px-3 text-sm font-extrabold tabular-nums text-white">
            <ClockIcon width={15} height={15} /> {Math.floor(remain / 60000)}:{String(Math.floor((remain % 60000) / 1000)).padStart(2, "0")}
          </span>
          <Button variant="dark" className="!min-h-10 !px-4 !text-sm" onClick={finish}>
            End interview
          </Button>
        </div>
        <Panel className="!p-4">
          <ol className="space-y-3" aria-live="polite">
            <AnimatePresence initial={false}>
              {turns.map((t, k) => (
                <motion.li key={k} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex ${t.from === "me" ? "justify-end" : ""}`}>
                  <p className={`max-w-[85%] rounded-[20px] px-4 py-3 text-[15px] ${t.from === "me" ? "rounded-br-md bg-ink text-white" : "rounded-bl-md bg-violet-soft"}`}>{t.text}</p>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
          <div ref={end} />
          <form onSubmit={answer} className="mt-4 flex items-end gap-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Your answer</span>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={3}
                autoFocus
                placeholder="Type your answer like you would say it"
                className="w-full resize-none rounded-[22px] border-[1.5px] border-line bg-white px-4 py-3 text-[15px] outline-none focus:border-violet focus:shadow-[0_0_0_4px_var(--color-violet-soft)]"
              />
            </label>
            <Button type="submit" variant="dark" disabled={!draft.trim()}>
              Answer
            </Button>
          </form>
          <p className="mt-2 text-[11px] text-muted">Voice answers are coming later. AI feedback can make mistakes.</p>
        </Panel>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Panel aria-labelledby="setup">
        <h2 id="setup" className="flex items-center gap-2 text-xl font-extrabold">
          <TargetIcon width={20} height={20} /> Set up your round
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <SelectField label="Role" value={cfg.role} onChange={(e) => setCfg({ ...cfg, role: e.target.value })} options={ROLES} />
          <SelectField label="Company type" value={cfg.company} onChange={(e) => setCfg({ ...cfg, company: e.target.value })} options={COMPANY} />
        </div>
        <div className="mt-5 space-y-4">
          <div>
            <p className="mb-1.5 text-sm font-semibold">Mode</p>
            <Segmented options={MODES} value={cfg.mode} onChange={(v) => setCfg({ ...cfg, mode: v })} label="Mode" />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Difficulty</p>
            <Segmented options={LEVELS} value={cfg.level} onChange={(v) => setCfg({ ...cfg, level: v })} label="Difficulty" />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Length</p>
            <Segmented options={LENGTHS} value={cfg.length} onChange={(v) => setCfg({ ...cfg, length: v })} label="Length" />
          </div>
        </div>
        <Button size="lg" className="mt-6 w-full" arrow disabled={left <= 0} onClick={start}>
          {left > 0 ? "Start interview" : "Monthly limit reached"}
        </Button>
        <p className="mt-2 text-center text-xs text-muted">
          {left} of {MONTHLY_LIMIT} interviews left this month
        </p>
      </Panel>
      <Panel aria-labelledby="hist">
        <h2 id="hist" className="text-lg font-extrabold">
          Past interviews
        </h2>
        {history.length ? (
          <ul className="mt-3 space-y-2">
            {history.map((h) => (
              <li key={h.id}>
                <button
                  onClick={() => {
                    setReport(h);
                    setPhase("report");
                  }}
                  className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-white p-2 pr-3 text-left hover:shadow-soft"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet-soft text-sm font-extrabold text-violet-deep">{h.overall}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{h.role}</span>
                    <span className="text-xs text-muted">
                      {h.mode} · {h.date}
                    </span>
                  </span>
                  <ArrowRight width={16} height={16} className="text-muted" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">Your reports show up here after each interview.</p>
        )}
      </Panel>
    </div>
  );
}

function InterviewReport({ r, onAgain }: { r: Report; onAgain: () => void }) {
  useEffect(() => {
    if (r.overall >= 70) {
      const t = setTimeout(() => burstConfetti(window.innerWidth / 2, 200, 40), 600);
      return () => clearTimeout(t);
    }
  }, [r.overall]);
  const bars = [
    { l: "Communication", v: r.comm },
    { l: "Technical depth", v: r.depth },
    { l: "Confidence", v: r.confidence },
  ];
  return (
    <div className="space-y-5 print:space-y-3">
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-card bg-violet p-6 text-white sm:p-8">
        <span aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/20 blur-3xl" />
        <p className="relative text-xs font-bold uppercase tracking-wider text-white/75">
          {r.mode} · {r.role} · {r.date}
        </p>
        <p className="relative mt-2 text-6xl font-extrabold tracking-tight">
          <Counter value={r.overall} />
          <span className="text-2xl text-white/70">/100</span>
        </p>
        <p className="relative mt-1 text-white/85">{r.overall >= 75 ? "Interview ready. Keep the streak going." : r.overall >= 55 ? "Good base. A few fixes below will lift your score." : "Keep practising. Short, structured answers will help most."}</p>
      </motion.section>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel>
          <h2 className="text-lg font-extrabold">Scores</h2>
          <ul className="mt-4 space-y-4">
            {bars.map((b) => (
              <li key={b.l}>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">{b.l}</span>
                  <span className="font-extrabold tabular-nums">{b.v}</span>
                </div>
                <Bar value={b.v / 100} tone="violet" className="mt-2 !h-2" label={b.l} />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <h2 className="text-lg font-extrabold">Tips</h2>
          <ul className="mt-3 space-y-2.5 text-[15px]">
            {r.tips.map((t) => (
              <li key={t} className="flex gap-2">
                <SparkIcon width={16} height={16} className="mt-1 shrink-0 text-violet-deep" /> {t}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <Panel>
        <h2 className="text-lg font-extrabold">A stronger answer</h2>
        <p className="mt-2 text-sm font-semibold text-muted">{r.sample.q}</p>
        <p className="mt-2 rounded-2xl bg-mint/30 p-4 text-[15px]">{r.sample.a}</p>
      </Panel>
      <div className="flex flex-col gap-2 sm:flex-row print:hidden">
        <Button onClick={onAgain} arrow>
          Practise again
        </Button>
        <Button variant="ghost" onClick={() => window.print()}>
          <FileIcon width={16} height={16} /> Download PDF
        </Button>
      </div>
    </div>
  );
}

/* ═════════ S-17 resume review ═════════ */
const TARGETS = ["Software engineer", "Data analyst", "Frontend developer", "Product analyst", "QA engineer"];
type Scan = { id: number; date: string; role: string; score: number };
const SECTIONS = [
  { name: "Contact details", ok: true, note: "Email, phone and LinkedIn are easy to find." },
  { name: "Summary", ok: false, note: "Three generic lines. Say what role you want and one proof that you can do it." },
  { name: "Experience", ok: true, note: "Good verbs. Add numbers to two more bullets (users, speed, %)." },
  { name: "Projects", ok: false, note: "Lead with the outcome, then the stack. Add a live link or GitHub." },
  { name: "Skills", ok: true, note: "Grouped well. Move tools you have not used in projects to the end." },
  { name: "Education", ok: true, note: "Clear. Add CGPA only if it is above 7.5." },
];

export function ResumeReview() {
  const [files, setFiles] = useState<UpFile[]>([]);
  const [role, setRole] = useState(TARGETS[0]);
  const [scans, setScans] = useStored<Scan[]>("resume-scans", [{ id: 1, date: "2 Nov", role: TARGETS[0], score: 58 }]);
  const [phase, setPhase] = useState<"idle" | "scanning" | "done">("idle");
  const [step, setStep] = useState(0);
  const [done, setDone] = useStored<string[]>("resume-actions", []);
  const [err, setErr] = useState<string>();
  const latest = scans[0];
  const steps = ["Reading your PDF", "Checking ATS format", `Matching ${role} keywords`, "Writing feedback"];

  const run = () => {
    if (!files.length) return setErr("Upload your resume as a PDF first");
    if (!uploadsDone(files)) return setErr("Wait for the upload to finish");
    setErr(undefined);
    setPhase("scanning");
    setStep(0);
    steps.forEach((_, i) => setTimeout(() => setStep(i + 1), 700 * (i + 1)));
    setTimeout(() => {
      const prev = scans[0]?.score ?? 50;
      const score = Math.min(92, prev + 6 + done.length * 3);
      setScans([{ id: Date.now(), date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" }), role, score }, ...scans].slice(0, 8));
      setPhase("done");
    }, 700 * (steps.length + 1));
  };

  const actions = ["Rewrite the summary for " + role.toLowerCase(), "Add numbers to 2 project bullets", "Add a GitHub link to each project", "Add missing keywords where they are true for you", "Keep it to one page"];
  const missing = role.includes("data") || role.includes("analyst") ? ["SQL", "Excel", "Tableau", "A/B testing", "Python (pandas)"] : ["REST APIs", "Git", "Unit testing", "System design", "Docker"];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
      <div className="space-y-5">
        <Panel aria-labelledby="up">
          <h2 id="up" className="text-lg font-extrabold">
            Upload and scan
          </h2>
          <div className="mt-4 space-y-4">
            <Uploader label="Resume (PDF)" accept={["pdf"]} maxMb={5} max={1} value={files} onChange={setFiles} />
            <SelectField label="Target role" value={role} onChange={(e) => setRole(e.target.value)} options={TARGETS} />
            {err && (
              <p role="alert" className="text-[13px] font-medium text-danger">
                {err}
              </p>
            )}
            <Button className="w-full" loading={phase === "scanning"} onClick={run}>
              {latest && phase !== "idle" ? "Re-run after edits" : "Scan my resume"}
            </Button>
          </div>
        </Panel>
        <Panel aria-labelledby="trend">
          <h2 id="trend" className="text-lg font-extrabold">
            Score over time
          </h2>
          <div className="mt-4 flex h-32 items-end gap-2">
            {[...scans].reverse().map((s, i) => (
              <div key={s.id} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[11px] font-bold tabular-nums">{s.score}</span>
                <motion.span className={`w-full max-w-10 rounded-t-xl ${i === scans.length - 1 ? "bg-brand" : "bg-brand-soft"}`} initial={{ height: 0 }} animate={{ height: `${s.score}%` }} transition={{ type: "spring", stiffness: 70, damping: 14, delay: i * 0.08 }} />
                <span className="text-[10px] text-muted">{s.date}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <AnimatePresence mode="wait">
        {phase === "scanning" ? (
          <motion.div key="scan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Panel className="grid min-h-80 place-items-center">
              <div className="w-full max-w-xs">
                <motion.span animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }} className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-soft text-brand-deep">
                  <FileIcon width={26} height={26} />
                </motion.span>
                <ul className="mt-6 space-y-2">
                  {steps.map((s, i) => (
                    <li key={s} className={`flex items-center gap-2 text-sm font-semibold ${i < step ? "" : "text-muted"}`}>
                      <span className={`grid h-6 w-6 place-items-center rounded-full ${i < step ? "bg-mint" : "bg-ink/5"}`}>{i < step ? <CheckIcon width={12} height={12} strokeWidth={3} /> : null}</span>
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            </Panel>
          </motion.div>
        ) : phase === "done" && latest ? (
          <motion.div key="done" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
            <section className="relative flex flex-wrap items-center gap-6 overflow-hidden rounded-card bg-ink p-6 text-white">
              <span aria-hidden className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-brand/30 blur-3xl" />
              <div className="relative h-32 w-32">
                <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden>
                  <circle cx="64" cy="64" r="54" fill="none" strokeWidth="11" className="stroke-white/10" />
                  <motion.circle cx="64" cy="64" r="54" fill="none" strokeWidth="11" strokeLinecap="round" className="stroke-brand" initial={{ pathLength: 0 }} animate={{ pathLength: latest.score / 100 }} transition={{ duration: 1.3 }} />
                </svg>
                <span className="absolute inset-0 grid place-items-center text-4xl font-extrabold">
                  <Counter value={latest.score} />
                </span>
              </div>
              <div className="relative min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-white/55">ATS score · {latest.role}</p>
                <p className="mt-1 text-2xl font-extrabold">{latest.score >= 75 ? "Ready to send" : latest.score >= 60 ? "Almost there" : "Needs a few fixes"}</p>
                {scans[1] && <p className="mt-1 text-sm text-mint">Up {latest.score - scans[1].score} points from your last scan</p>}
              </div>
            </section>
            <Panel>
              <h2 className="text-lg font-extrabold">Section feedback</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {SECTIONS.map((s) => (
                  <li key={s.name} className="rounded-2xl bg-white p-3.5">
                    <p className="flex items-center justify-between gap-2 font-bold">
                      {s.name} <Chip tone={s.ok ? "mint" : "butter"}>{s.ok ? "Good" : "Fix this"}</Chip>
                    </p>
                    <p className="mt-1 text-sm text-muted">{s.note}</p>
                  </li>
                ))}
              </ul>
            </Panel>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Panel>
                <h2 className="text-lg font-extrabold">Missing keywords</h2>
                <p className="mt-1 text-sm text-muted">Add them only where they are true for you.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {missing.map((k, i) => (
                    <motion.span key={k} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + i * 0.06, type: "spring" }} className="rounded-pill border-[1.5px] border-dashed border-brand-deep/40 bg-brand-soft px-3 py-1.5 text-sm font-bold text-brand-deep">
                      {k}
                    </motion.span>
                  ))}
                </div>
              </Panel>
              <Panel>
                <h2 className="text-lg font-extrabold">To do</h2>
                <ul className="mt-3 space-y-2">
                  {actions.map((a) => (
                    <li key={a}>
                      <Checkbox checked={done.includes(a)} onChange={(v) => setDone(v ? [...done, a] : done.filter((x) => x !== a))} label={a} />
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>
          </motion.div>
        ) : (
          <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <EmptyState title="Get your ATS score" body="Upload your resume and pick the role you want. You get a score, section feedback, missing keywords and a short to-do list." />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
