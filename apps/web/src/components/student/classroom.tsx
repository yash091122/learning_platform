"use client";

/* S-05 Live classroom. In production the page first gets a short-lived signed playback token
   (enrolled + paid + time window, checked on the server), plays the Cloudflare Stream HLS feed,
   and sends a heartbeat every 30 s so attendance can be worked out (present = 60% of class).
   Here the stream is a stand-in so every state can be tried: add ?state=waiting|live|ended|denied
   or ?net=weak to the URL. */

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { TUTORS } from "@/lib/catalog";
import { student } from "@/lib/data";
import { assignments, at, clock, courseById, fmtTime, JOIN_EARLY_MS, materials, type Session } from "@/lib/student";
import { useNow, useStored } from "@/lib/use-now";
import { ArrowLeft, ArrowRight, CheckIcon, ClockIcon, CloseIcon, ExternalIcon, LockIcon, StarIcon, UsersIcon, WifiOffIcon } from "../icons";
import { Button, ButtonLink, Dialog, useToast } from "../kit";
import { RollingDigits } from "../motion";
import { Avatar, LiveBadge } from "../ui";
import { Chip, KindIcon } from "./kit";
import { Glass } from "../glass";

type Phase = "waiting" | "live" | "ended" | "denied";

export function Classroom({ s }: { s: Session }) {
  const params = useSearchParams();
  const now = useNow(1000);
  const forced = params.get("state") as Phase | null;
  const start = now ? at(now, s.day, s.time) : 0;
  const end = start + s.durationMin * 60_000;
  const auto: Phase = s.live ? "live" : !now ? "waiting" : now > end ? "ended" : now >= start ? "live" : "waiting";
  const [left, setLeft] = useState(false);
  const phase: Phase = left ? "ended" : (forced ?? auto);
  const course = courseById(s.courseId)!;
  const tutor = TUTORS.find((t) => t.name === s.tutor);

  if (!now) return <div className="skeleton aspect-video rounded-card" aria-busy="true" aria-label="Loading classroom" />;
  if (phase === "denied") return <Denied courseId={s.courseId} />;
  if (phase === "ended") return <Ended s={s} />;
  if (phase === "waiting") return <Waiting s={s} start={start} now={now} tutorSeed={tutor?.avatarSeed ?? 0} />;
  return <LiveRoom s={s} courseTitle={course.title} tutorSeed={tutor?.avatarSeed ?? 0} weak={params.get("net") === "weak"} onLeave={() => setLeft(true)} />;
}

/* ═════════ waiting room ═════════ */
function Waiting({ s, start, now, tutorSeed }: { s: Session; start: number; now: number; tutorSeed: number }) {
  const [checks, setChecks] = useState<string[]>([]);
  const until = start - now;
  const open = until <= JOIN_EARLY_MS;
  const notes = materials.filter((m) => m.courseId === s.courseId).slice(0, 3);
  const d = Math.floor(until / 86400e3);
  const hms = `${String(Math.floor((until % 86400e3) / 3600e3)).padStart(2, "0")}:${String(Math.floor((until % 3600e3) / 60e3)).padStart(2, "0")}:${String(Math.floor((until % 60e3) / 1000)).padStart(2, "0")}`;
  const ITEMS = ["My internet is stable", "Headphones are on", "Notebook and pen ready"];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative isolate overflow-hidden rounded-card bg-ink p-6 text-white sm:p-8">
        <motion.span aria-hidden className="absolute -left-20 -top-24 -z-10 h-72 w-72 rounded-full bg-violet/40 blur-3xl" animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 6, repeat: Infinity }} />
        <span aria-hidden className="absolute -bottom-24 -right-10 -z-10 h-72 w-72 rounded-full bg-brand/25 blur-3xl" />
        <Chip tone="brand">Waiting room</Chip>
        <h1 className="mt-4 text-[clamp(1.75rem,1.3rem+1.8vw,2.75rem)] font-extrabold leading-[1.05] tracking-tight">{s.title}</h1>
        <p className="mt-3 flex items-center gap-2 text-white/75">
          <Avatar seed={tutorSeed} size={28} ring={false} /> {s.tutor} · {fmtTime(start)} · {s.durationMin} min
        </p>
        <p className="mt-8 text-xs font-bold uppercase tracking-wider text-white/55">{until > 0 ? "Class starts in" : "Class time"}</p>
        <p className="mt-1 text-[clamp(2.5rem,1.8rem+3vw,4.5rem)] font-extrabold leading-none tracking-tight tabular-nums">
          {until > 0 ? (
            <>
              {d > 0 && <span>{d}d </span>}
              <RollingDigits value={hms} />
            </>
          ) : (
            "Now"
          )}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          {open ? (
            <Link href="?state=live" className="inline-flex min-h-14 items-center gap-2 rounded-pill bg-live px-7 font-extrabold text-white shadow-[0_14px_30px_-10px_var(--color-live)]"><Liquid />
              Join class <ArrowRight width={18} height={18} />
            </Link>
          ) : (
            <span className="inline-flex min-h-14 items-center gap-2 rounded-pill bg-white/10 px-6 font-bold text-white/70">
              <LockIcon width={17} height={17} /> Join opens 10 min before
            </span>
          )}
          {open && until > 0 && <p className="text-sm text-white/70">Waiting for the tutor to start. You can join and wait inside.</p>}
        </div>
      </motion.section>

      <aside className="space-y-4">
        <section className="wob relative rounded-card p-5" aria-labelledby="check">
          <Glass most={32} />
          <h2 id="check" className="text-lg font-extrabold">
            Quick check
          </h2>
          <ul className="mt-3 space-y-2">
            {ITEMS.map((c) => {
              const on = checks.includes(c);
              return (
                <li key={c}>
                  <button
                    onClick={() => setChecks(on ? checks.filter((x) => x !== c) : [...checks, c])}
                    aria-pressed={on}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left text-sm font-semibold transition-colors ${on ? "bg-mint/40" : "bg-white hover:bg-app"}`}
                  >
                    <motion.span animate={on ? { scale: [1, 1.3, 1] } : {}} className={`grid h-7 w-7 place-items-center rounded-full ${on ? "bg-ink text-mint" : "border-[1.5px] border-line"}`}>
                      {on && <CheckIcon width={14} height={14} strokeWidth={3} />}
                    </motion.span>
                    {c}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="wob relative rounded-card p-5" aria-labelledby="pre">
          <Glass most={32} />
          <h2 id="pre" className="text-lg font-extrabold">
            Today&apos;s materials
          </h2>
          <ul className="mt-3 space-y-2">
            {notes.map((m) => (
              <li key={m.id} className="flex items-center gap-3">
                <KindIcon kind={m.kind} size={38} />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{m.name}</span>
              </li>
            ))}
          </ul>
          <Link href="/dashboard/materials" className="mt-3 inline-flex text-sm font-bold text-brand-deep underline underline-offset-2">
            Open all materials
          </Link>
        </section>
      </aside>
    </div>
  );
}

/* ═════════ live ═════════ */
type ChatMsg = { id: number; name: string; text: string; tutor?: boolean; me?: boolean };
const SEED_CHAT: ChatMsg[] = [
  { id: 1, name: "Riya", text: "Hello ma'am!" },
  { id: 2, name: "Kabir", text: "Audio is clear" },
  { id: 3, name: "Neha Kapoor", text: "Welcome everyone. We start with 0/1 knapsack in a minute.", tutor: true },
];
const INCOMING = ["Can you zoom in a bit?", "Why do we go from the back in 1D dp?", "Got it 🔥", "Is this asked in OAs?", "Makes sense now", "Can we do this top-down too?"];
const NAMES = ["Ishita", "Om", "Dev", "Sara", "Meera"];
const POLL = { q: "What is the time complexity of 0/1 knapsack with a 1D array?", options: ["O(n)", "O(n · W)", "O(W)", "O(2ⁿ)"], results: [8, 71, 12, 9] };
const TABS = ["Chat", "Q&A", "Resources"] as const;

function LiveRoom({ s, courseTitle, tutorSeed, weak, onLeave }: { s: Session; courseTitle: string; tutorSeed: number; weak: boolean; onLeave: () => void }) {
  const toast = useToast();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Chat");
  const [chat, setChat] = useState(SEED_CHAT);
  const [draft, setDraft] = useState("");
  const [hand, setHand] = useState<number | null>(null);
  const [poll, setPoll] = useState<"none" | "open" | "closed">("none");
  const [vote, setVote] = useState<number | null>(null);
  const [report, setReport] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [reconnecting, setReconnecting] = useState(weak);
  const [viewers, setViewers] = useState(38);
  const [watched, setWatched] = useState(0);
  const [elapsed, setElapsed] = useState(23 * 60);
  const [seenNote, setSeenNote] = useStored("live-delay-note", false);
  const [leave, setLeave] = useState(false);
  const chatEnd = useRef<HTMLDivElement>(null);

  // timers: class clock, classmates chatting, viewers drifting, poll, weak network
  useEffect(() => {
    const tick = setInterval(() => setElapsed((e) => e + 1), 1000);
    const talk = setInterval(() => {
      setChat((c) => [...c.slice(-40), { id: Date.now(), name: NAMES[Math.floor(Math.random() * NAMES.length)], text: INCOMING[Math.floor(Math.random() * INCOMING.length)] }]);
      setViewers((v) => Math.max(30, v + (Math.random() > 0.5 ? 1 : -1)));
    }, 6000);
    const p1 = setTimeout(() => setPoll("open"), 9000);
    const p2 = setTimeout(() => setPoll("closed"), 24000);
    const net = weak ? setTimeout(() => setReconnecting(false), 4500) : undefined;
    return () => {
      clearInterval(tick);
      clearInterval(talk);
      clearTimeout(p1);
      clearTimeout(p2);
      if (net) clearTimeout(net);
    };
  }, [weak]);

  // drop to "Reconnecting" if the device goes offline; resume when back
  useEffect(() => {
    const off = () => setReconnecting(true);
    const on = () => setReconnecting(false);
    window.addEventListener("offline", off);
    window.addEventListener("online", on);
    return () => {
      window.removeEventListener("offline", off);
      window.removeEventListener("online", on);
    };
  }, []);

  // attendance heartbeat every 30 s while playing
  useEffect(() => {
    if (reconnecting) return;
    const hb = setInterval(() => setWatched((w) => w + 30), 30_000);
    return () => clearInterval(hb);
  }, [reconnecting]);

  useEffect(() => {
    if (poll === "open") toast({ tone: "info", text: "Your tutor started a poll" });
  }, [poll, toast]);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ block: "nearest" });
  }, [chat, tab]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setChat((c) => [...c, { id: Date.now(), name: student.name, text: draft.trim(), me: true }]);
    setDraft("");
  };

  const panel = (
    <div className="flex h-full min-h-0 flex-col">
      <div role="tablist" aria-label="Class panel" className="flex gap-1 rounded-pill bg-ink/5 p-1">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`relative min-h-10 flex-1 rounded-pill text-sm font-bold ${tab === t ? "text-white" : "text-ink/70"}`}>
            {tab === t && <motion.span layoutId="live-tab" className="absolute inset-0 rounded-pill bg-ink" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
            <span className="relative">
              {t}
              {t === "Q&A" && hand !== null && " ✋"}
            </span>
          </button>
        ))}
      </div>

      {tab === "Chat" && (
        <>
          <AnimatePresence>{poll !== "none" && <PollCard state={poll} vote={vote} onVote={setVote} />}</AnimatePresence>
          <ul className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1" aria-live="polite">
            <AnimatePresence initial={false}>
              {chat.map((m) => (
                <motion.li key={m.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className={`rounded-2xl px-3 py-2 text-sm ${m.tutor ? "bg-brand-soft" : m.me ? "bg-ink text-white" : "bg-white"}`}>
                  <span className={`mr-1.5 text-xs font-extrabold ${m.tutor ? "text-brand-deep" : m.me ? "text-brand" : "text-violet-deep"}`}>
                    {m.me ? "You" : m.name}
                    {m.tutor && " · Tutor"}
                  </span>
                  {m.text}
                </motion.li>
              ))}
            </AnimatePresence>
            <div ref={chatEnd} />
          </ul>
          <form onSubmit={send} className="mt-3 flex gap-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Message</span>
              <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={300} placeholder="Say something" className="h-11 w-full rounded-pill border-[1.5px] border-line bg-white px-4 text-sm outline-none focus:border-brand" />
            </label>
            <button type="submit" aria-label="Send" className="grid h-11 w-11 place-items-center rounded-full bg-ink text-white disabled:opacity-40" disabled={!draft.trim()}><Liquid />
              <ArrowRight width={17} height={17} />
            </button>
          </form>
        </>
      )}

      {tab === "Q&A" && (
        <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
          <p className="text-sm text-muted">Raise your hand to join the queue. Your tutor answers on air, one by one.</p>
          <div className="rounded-2xl bg-white p-4 text-center">
            {hand === null ? (
              <Button className="w-full" onClick={() => setHand(4)}>
                ✋ Raise hand
              </Button>
            ) : (
              <>
                <p className="text-sm text-muted">You are in the queue</p>
                <p className="text-4xl font-extrabold">#{hand}</p>
                <button onClick={() => setHand(null)} className="mt-2 min-h-11 rounded-pill px-4 text-sm font-bold text-danger hover:bg-danger/10">
                  Lower hand
                </button>
              </>
            )}
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Answered today</p>
          <ul className="space-y-2 text-sm">
            <li className="rounded-2xl bg-white p-3">Why do we loop the weights backwards? · Riya</li>
            <li className="rounded-2xl bg-white p-3">Can items be split in 0/1 knapsack? · Om</li>
          </ul>
        </div>
      )}

      {tab === "Resources" && (
        <ul className="mt-4 flex-1 space-y-2 overflow-y-auto">
          {materials
            .filter((m) => m.courseId === s.courseId)
            .map((m) => (
              <li key={m.id} className="flex items-center gap-3 rounded-2xl bg-white p-2">
                <KindIcon kind={m.kind} size={38} />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{m.name}</span>
                <Link href="/dashboard/materials" aria-label={`Open ${m.name}`} target="_blank" className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5">
                  <ExternalIcon width={15} height={15} />
                </Link>
              </li>
            ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0">
        {/* top bar */}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <LiveBadge />
          <span className="inline-flex items-center gap-1 rounded-pill bg-white/70 px-3 py-1 text-xs font-bold tabular-nums">
            <ClockIcon width={13} height={13} /> {clock(elapsed)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-pill bg-white/70 px-3 py-1 text-xs font-bold" aria-label={`${viewers} watching`}>
            <UsersIcon width={13} height={13} /> {viewers} watching
          </span>
          <span className="ml-auto text-xs text-muted">{watched > 0 ? `Attendance logged · ${Math.round(watched / 60)} min` : "Attendance is logged as you watch"}</span>
        </div>

        {/* pinned message */}
        <div className="mb-3 flex items-start gap-2 rounded-2xl border-[1.5px] border-brand/50 bg-brand-soft p-3 text-sm">
          <span aria-hidden>📌</span>
          <p>
            <span className="font-bold">Pinned by {s.tutor}:</span> Today&apos;s practice list is in Resources. Try 2 problems before Friday.
          </p>
        </div>

        {/* player (goes full screen in phone landscape) */}
        <div className="relative isolate aspect-video overflow-hidden rounded-card bg-ink text-white [@media(orientation:landscape)_and_(max-height:520px)]:fixed [@media(orientation:landscape)_and_(max-height:520px)]:inset-0 [@media(orientation:landscape)_and_(max-height:520px)]:z-[60] [@media(orientation:landscape)_and_(max-height:520px)]:aspect-auto [@media(orientation:landscape)_and_(max-height:520px)]:rounded-none">
          <div className="absolute inset-[5%] -z-10 flex flex-col justify-center rounded-2xl bg-white/[0.04] p-[5%]">
            <p className="text-[clamp(0.6rem,1.3vw,0.85rem)] font-bold uppercase tracking-wider text-brand">Screen share · {courseTitle}</p>
            <p className="mt-2 text-[clamp(1.1rem,3vw,2.2rem)] font-extrabold leading-tight">{s.title}</p>
            <pre className="mt-4 hidden font-mono text-[clamp(0.6rem,1.2vw,0.85rem)] leading-relaxed text-white/60 sm:block">{`for (item : items)\n  for (w = W; w >= item.wt; w--)\n    dp[w] = max(dp[w], dp[w - item.wt] + item.val);`}</pre>
          </div>
          <motion.span className="absolute bottom-[6%] right-[4%] origin-bottom-right scale-[0.6] rounded-[22px] ring-2 ring-white/40 sm:scale-100" animate={{ scale: [1, 1.03, 1] }} transition={{ duration: 3, repeat: Infinity }}>
            <span className="block overflow-hidden rounded-[20px]">
              <Avatar seed={tutorSeed} size={88} ring={false} />
            </span>
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-pill bg-ink px-2 py-0.5 text-[10px] font-bold">{s.tutor}</span>
          </motion.span>
          <AnimatePresence>
            {reconnecting && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 grid place-items-center bg-ink/70 backdrop-blur-sm" role="status">
                <div className="text-center">
                  <motion.span animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 1.2, repeat: Infinity }} className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/10">
                    <WifiOffIcon width={24} height={24} />
                  </motion.span>
                  <p className="mt-3 font-extrabold">Reconnecting…</p>
                  <p className="text-sm text-white/70">Lowering quality. The class will resume on its own.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <span className="absolute left-3 top-3 rounded-pill bg-ink/60 px-2 py-0.5 text-[10px] font-bold backdrop-blur">{reconnecting ? "360p" : "Auto · 720p"}</span>
        </div>

        {!seenNote && (
          <div className="mt-3 flex items-center gap-3 rounded-2xl bg-white/80 p-3 text-sm">
            <span className="min-w-0 flex-1">The stream runs about 3 seconds behind the tutor, so answers in chat may arrive a moment late.</span>
            <button onClick={() => setSeenNote(true)} className="min-h-10 rounded-pill bg-ink px-4 text-xs font-bold text-white"><Liquid />
              Got it
            </button>
          </div>
        )}

        {/* controls */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button variant={hand !== null ? "dark" : "ghost"} onClick={() => (hand === null ? setHand(4) : setHand(null))} aria-pressed={hand !== null}>
            ✋ {hand !== null ? `In queue #${hand}` : "Raise hand"}
          </Button>
          <Button variant="ghost" onClick={() => setReport(true)}>
            Report a problem
          </Button>
          <Button variant="ghost" className="lg:hidden" onClick={() => setSheet(true)}>
            Chat & polls {poll === "open" && <span className="h-2 w-2 rounded-full bg-live" />}
          </Button>
          <Button variant="ghost" className="ml-auto !text-danger" onClick={() => setLeave(true)}>
            Leave
          </Button>
        </div>
      </div>

      {/* desktop side panel */}
      <aside className="wob hidden h-[calc(100dvh-7rem)] min-h-[520px] rounded-card p-4 lg:sticky lg:top-6 lg:block">
        <Glass most={32} />
        {panel}
      </aside>

      {/* mobile bottom sheet */}
      <AnimatePresence>
        {sheet && (
          <>
            <motion.div className="fixed inset-0 z-[70] bg-ink/40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(false)} />
            <motion.div
              role="dialog"
              aria-label="Chat and polls"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.5 }}
              onDragEnd={(_, i) => i.offset.y > 100 && setSheet(false)}
              className="pb-safe fixed inset-x-0 bottom-0 z-[80] flex h-[72dvh] flex-col rounded-t-[32px] bg-app p-4 lg:hidden"
            >
              <div className="mb-3 flex items-center justify-between">
                <span aria-hidden className="mx-auto h-1.5 w-12 rounded-pill bg-ink/15" />
                <button onClick={() => setSheet(false)} aria-label="Close" className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5">
                  <CloseIcon width={18} height={18} />
                </button>
              </div>
              {panel}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <ReportDialog open={report} onClose={() => setReport(false)} />
      <Dialog open={leave} onClose={() => setLeave(false)} title="Leave the class?">
        <p className="text-muted">You can rejoin any time while the class is live. Time away is not counted for attendance.</p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setLeave(false)}>
            Stay
          </Button>
          <Button variant="dark" onClick={onLeave}>
            Leave class
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

function PollCard({ state, vote, onVote }: { state: "open" | "closed"; vote: number | null; onVote: (i: number) => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: -10, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} className="mt-3 overflow-hidden rounded-2xl border-[1.5px] border-violet bg-violet-soft p-3">
      <p className="text-[11px] font-bold uppercase tracking-wider text-violet-deep">{state === "open" ? "Poll · tap an answer" : "Poll results"}</p>
      <p className="mt-1 text-sm font-bold">{POLL.q}</p>
      <ul className="mt-2 space-y-1.5">
        {POLL.options.map((o, i) => (
          <li key={o}>
            <button
              disabled={state === "closed" || vote !== null}
              onClick={() => onVote(i)}
              className={`relative flex min-h-10 w-full items-center justify-between overflow-hidden rounded-xl px-3 text-left text-sm font-semibold ${vote === i ? "ring-2 ring-ink" : ""} bg-white disabled:cursor-default`}
            >
              {state === "closed" && <motion.span className={`absolute inset-y-0 left-0 ${i === 1 ? "bg-mint" : "bg-ink/10"}`} initial={{ width: 0 }} animate={{ width: `${POLL.results[i]}%` }} transition={{ type: "spring", stiffness: 60, damping: 14 }} />}
              <span className="relative">{o}</span>
              {state === "closed" && <span className="relative font-extrabold tabular-nums">{POLL.results[i]}%</span>}
            </button>
          </li>
        ))}
      </ul>
      {state === "open" && vote !== null && <p className="mt-2 text-xs text-muted">Thanks! Results show when your tutor closes the poll.</p>}
    </motion.div>
  );
}

function ReportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [pick, setPick] = useState<string | null>(null);
  return (
    <Dialog open={open} onClose={onClose} title="What is wrong?">
      <div className="grid grid-cols-3 gap-2">
        {["Sound", "Video", "Lag"].map((p) => (
          <button key={p} onClick={() => setPick(p)} aria-pressed={pick === p} className={`min-h-16 rounded-2xl border-[1.5px] font-bold ${pick === p ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
            {p}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">Tip: lower quality from the player or switch to mobile data if Wi-Fi is weak.</p>
      <Button
        className="mt-5 w-full"
        disabled={!pick}
        onClick={() => {
          toast({ tone: "success", text: "Thanks. Our team is looking at it right now." });
          setPick(null);
          onClose();
        }}
      >
        Send report
      </Button>
    </Dialog>
  );
}

/* ═════════ ended ═════════ */
function Ended({ s }: { s: Session }) {
  const [stars, setStars] = useStored<Record<string, number>>("class-feedback", {});
  const hw = assignments.find((a) => a.courseId === s.courseId && a.status === "pending");
  const rated = stars[s.id];
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-xl text-center">
      <motion.p initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 12 }} className="text-6xl" aria-hidden>
        👋
      </motion.p>
      <h1 className="mt-4 text-[clamp(1.75rem,1.4rem+1.4vw,2.5rem)] font-extrabold tracking-tight">Thanks for joining!</h1>
      <p className="mt-2 text-muted">The recording of “{s.title}” will appear here soon. We will notify you when it is ready.</p>
      <div className="wob relative mt-6 rounded-card p-5">
        <Glass most={32} />
        <p className="font-extrabold">How was today&apos;s class?</p>
        <div className="mt-3 flex justify-center gap-1" role="radiogroup" aria-label="Rate the class">
          {[1, 2, 3, 4, 5].map((n) => (
            <motion.button
              key={n}
              role="radio"
              aria-checked={rated === n}
              aria-label={`${n} stars`}
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.85 }}
              onClick={() => setStars({ ...stars, [s.id]: n })}
              className={`grid h-12 w-12 place-items-center ${n <= (rated ?? 0) ? "text-butter" : "text-ink/15"}`}
            >
              <StarIcon width={32} height={32} />
            </motion.button>
          ))}
        </div>
        {rated && <p className="mt-2 text-sm text-success">Thanks! Your tutor sees this.</p>}
      </div>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        {hw && (
          <ButtonLink href={`/dashboard/assignments/${hw.id}`} arrow>
            Open homework
          </ButtonLink>
        )}
        <ButtonLink href="/dashboard" variant="ghost">
          Back to home
        </ButtonLink>
      </div>
    </motion.div>
  );
}

function Denied({ courseId }: { courseId: string }) {
  return (
    <div className="mx-auto max-w-md pt-6 text-center">
      <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-blush">
        <LockIcon width={32} height={32} />
      </span>
      <h1 className="mt-5 text-3xl font-extrabold tracking-tight">This class is for enrolled students</h1>
      <p className="mt-2 text-muted">Join the batch to watch live classes and get the recordings.</p>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <ButtonLink href="/courses" arrow>
          See the course
        </ButtonLink>
        <ButtonLink href="/dashboard" variant="ghost">
          <ArrowLeft width={16} height={16} /> My dashboard
        </ButtonLink>
      </div>
      <p className="sr-only">{courseId}</p>
    </div>
  );
}
