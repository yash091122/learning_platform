"use client";

/* T-09 Live control room: stream preview in the middle, chat / Q&A / polls / people / resources / notes on the side.
   Students and their messages are simulated. Add ?net=drop to try the dropped-stream state. */

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { batchCourse, getTBatch, ME, studentsOf, type TSession } from "@/lib/tutor";
import { useStored } from "@/lib/use-now";
import { ArrowRight, CheckIcon, ClockIcon, CloseIcon, UsersIcon, VideoIcon, WifiOffIcon } from "../icons";
import { Button, Dialog, Field, useToast } from "../kit";
import { clock } from "@/lib/student";
import { Avatar, LiveBadge, Toggle } from "../ui";
import { Chip } from "../student/kit";
import { shareScreen, useCamera } from "./media";
import { Glass } from "../glass";

type Msg = { id: number; who: string; seed: number; text: string; pinned?: boolean };
type Hand = { id: string; name: string; seed: number; at: string; done?: boolean };
type Poll = { q: string; options: string[]; votes: number[]; state: "draft" | "open" | "closed"; showResults: boolean };
const PANELS = ["Chat", "Q&A", "Polls", "People", "Resources", "Notes"] as const;
type PanelName = (typeof PANELS)[number];
const LINES = ["Ma'am can you zoom in?", "Why backwards loop?", "Got it 🔥", "Is this asked in OAs?", "Can we do top-down too?", "Audio is clear", "Makes sense now", "What about unbounded knapsack?"];
const RECONNECT_WINDOW = 5 * 60;

export function ControlRoom({ s }: { s: TSession }) {
  const params = useSearchParams();
  const toast = useToast();
  const b = getTBatch(s.batchId)!;
  const roster = studentsOf(b.id);
  const cam = useCamera();
  const [screen, setScreen] = useState<MediaStream | null>(null);
  const [muted, setMuted] = useState(false);
  const [camIdx, setCamIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [joined, setJoined] = useState<{ id: string; at: number }[]>([]);
  const [panel, setPanel] = useState<PanelName>("Chat");
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 1, who: roster[1]?.name ?? "Student", seed: roster[1]?.seed ?? 0, text: "Hello ma'am!" }]);
  const [mutedPeople, setMutedPeople] = useState<string[]>([]);
  const [slow, setSlow] = useState(false);
  const [hands, setHands] = useState<Hand[]>([]);
  const [poll, setPoll] = useState<Poll>({ q: "", options: ["", ""], votes: [0, 0], state: "draft", showResults: true });
  const [resources, setResources] = useState<string[]>([]);
  const [notes, setNotes] = useStored(`notes-${s.id}`, "");
  const [drop, setDrop] = useState(params.get("net") === "drop");
  const [dropLeft, setDropLeft] = useState(RECONNECT_WINDOW);
  const [ending, setEnding] = useState(false);
  const [ended, setEnded] = useState(false);
  const [sheet, setSheet] = useState(false);
  const main = useRef<HTMLVideoElement>(null);
  const pip = useRef<HTMLVideoElement>(null);
  const { start: startCam } = cam;

  // camera on entry (browser mode); OBS users simply see the feed placeholder
  useEffect(() => {
    const t = setTimeout(() => void startCam(), 0);
    return () => clearTimeout(t);
  }, [startCam]);
  useEffect(() => {
    if (main.current) main.current.srcObject = screen ?? cam.stream;
    if (pip.current) pip.current.srcObject = screen ? cam.stream : null;
  }, [screen, cam.stream]);
  useEffect(() => {
    cam.stream?.getAudioTracks().forEach((t) => (t.enabled = !muted));
  }, [muted, cam.stream]);

  // class clock, students joining, chat and hands (simulated)
  useEffect(() => {
    if (ended) return;
    const tick = setInterval(() => setElapsed((e) => e + 1), 1000);
    const join = setInterval(() => setJoined((j) => (j.length < roster.length ? [...j, { id: roster[j.length].id, at: Date.now() }] : j)), 700);
    const talk = setInterval(() => {
      const p = roster[Math.floor(Math.random() * roster.length)];
      setMsgs((m) => [...m.slice(-60), { id: Date.now(), who: p.name, seed: p.seed, text: LINES[Math.floor(Math.random() * LINES.length)] }]);
    }, 5000);
    const hand = setTimeout(() => setHands([{ id: roster[2].id, name: roster[2].name, seed: roster[2].seed, at: "Just now" }, { id: roster[5].id, name: roster[5].name, seed: roster[5].seed, at: "Just now" }]), 7000);
    return () => {
      clearInterval(tick);
      clearInterval(join);
      clearInterval(talk);
      clearTimeout(hand);
    };
  }, [ended, roster]);

  // poll votes trickle in while open
  useEffect(() => {
    if (poll.state !== "open") return;
    const t = setInterval(() => setPoll((p) => ({ ...p, votes: p.votes.map((v, i) => v + (Math.random() < (i === 1 ? 0.7 : 0.25) ? 1 : 0)) })), 900);
    return () => clearInterval(t);
  }, [poll.state]);

  // dropped stream: keep the class open for 5 minutes, then offer the backup link
  useEffect(() => {
    const off = () => setDrop(true);
    window.addEventListener("offline", off);
    return () => window.removeEventListener("offline", off);
  }, []);
  useEffect(() => {
    if (!drop) return;
    const t = setInterval(() => setDropLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(t);
  }, [drop]);

  const toggleScreen = async () => {
    if (screen) {
      screen.getTracks().forEach((t) => t.stop());
      setScreen(null);
      return;
    }
    const sc = await shareScreen();
    if (!sc) return toast({ tone: "error", text: "Screen sharing was cancelled or is not allowed" });
    sc.getVideoTracks()[0].addEventListener("ended", () => setScreen(null));
    setScreen(sc);
  };
  const switchCam = () => {
    const cams = cam.devices.cams;
    if (cams.length < 2) return toast({ tone: "info", text: "Only one camera found" });
    const next = (camIdx + 1) % cams.length;
    setCamIdx(next);
    void cam.start(cams[next].deviceId);
  };
  const end = () => {
    screen?.getTracks().forEach((t) => t.stop());
    cam.stop();
    setEnding(false);
    setEnded(true);
  };

  if (ended) return <Ended s={s} batchName={b.name} attended={joined.length} total={roster.length} elapsed={elapsed} />;

  const late = (at: number) => joined.length > 0 && at - joined[0].at > 10_000;
  const health = drop ? 0 : 3;
  const panelBody = (
    <div className="flex h-full min-h-0 flex-col">
      <div role="tablist" aria-label="Class tools" className="no-scrollbar flex gap-1 overflow-x-auto rounded-pill bg-ink/5 p-1">
        {PANELS.map((p) => (
          <button key={p} role="tab" aria-selected={panel === p} onClick={() => setPanel(p)} className={`relative min-h-10 shrink-0 rounded-pill px-3 text-sm font-bold ${panel === p ? "text-white" : "text-ink/70"}`}>
            {panel === p && <motion.span layoutId="cr-tab" className="absolute inset-0 rounded-pill bg-ink" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
            <span className="relative">
              {p}
              {p === "Q&A" && hands.filter((h) => !h.done).length > 0 && <span className="ml-1 rounded-pill bg-live px-1.5 text-[10px] text-white">{hands.filter((h) => !h.done).length}</span>}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
        {panel === "Chat" && <ChatPanel msgs={msgs} setMsgs={setMsgs} muted={mutedPeople} setMuted={setMutedPeople} slow={slow} setSlow={setSlow} />}
        {panel === "Q&A" && <HandsPanel hands={hands} setHands={setHands} />}
        {panel === "Polls" && <PollPanel poll={poll} setPoll={setPoll} />}
        {panel === "People" && (
          <div>
            <p className="text-sm">
              <b className="text-2xl">{joined.length}</b> of {roster.length} watching
            </p>
            <ul className="mt-2 space-y-1">
              {joined.map((j) => {
                const p = roster.find((r) => r.id === j.id)!;
                return (
                  <motion.li key={j.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2 rounded-xl bg-white p-2 text-sm">
                    <Avatar seed={p.seed} size={28} ring={false} />
                    <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                    {late(j.at) && <Chip tone="butter">Late</Chip>}
                  </motion.li>
                );
              })}
            </ul>
          </div>
        )}
        {panel === "Resources" && <ResourcesPanel list={resources} onAdd={(r) => setResources([r, ...resources])} />}
        {panel === "Notes" && (
          <label className="block h-full">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">Private notes (only you)</span>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Things to revisit next class…" className="mt-2 h-64 w-full resize-none rounded-2xl border-[1.5px] border-line bg-white p-3 text-sm outline-none focus:border-brand" />
          </label>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      {/* compact top bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-pill bg-ink px-3 py-2 text-white">
        <LiveBadge />
        <span className="inline-flex items-center gap-1 text-sm font-bold tabular-nums">
          <ClockIcon width={14} height={14} /> {clock(elapsed)}
        </span>
        <span className="inline-flex items-center gap-1 text-sm font-bold">
          <UsersIcon width={14} height={14} /> {joined.length}
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/70" aria-label={drop ? "Connection lost" : "Connection good"}>
          <span className="flex items-end gap-0.5" aria-hidden>
            {[1, 2, 3].map((i) => (
              <span key={i} className={`w-1 rounded-sm ${i <= health ? "bg-success" : "bg-white/25"}`} style={{ height: 4 + i * 3 }} />
            ))}
          </span>
          <span className="hidden sm:inline">{drop ? "Lost" : "Good"}</span>
        </span>
        <span className="ml-auto hidden truncate text-sm text-white/60 md:block">{s.topic}</span>
        <button onClick={() => setEnding(true)} className="ml-auto min-h-10 rounded-pill bg-live px-4 text-sm font-extrabold md:ml-2"><Liquid />
          End class
        </button>
      </div>

      <AnimatePresence>
        {drop && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} role="alert" className="overflow-hidden rounded-card bg-butter/60 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <WifiOffIcon width={20} height={20} />
              <p className="min-w-0 flex-1 text-sm">
                <b>Reconnecting…</b> The class stays open for {Math.floor(dropLeft / 60)}:{String(dropLeft % 60).padStart(2, "0")}. Students see a “Tutor is reconnecting” screen.
              </p>
              <Button variant="dark" onClick={() => toast({ tone: "success", text: `Backup link sent to ${b.seatsFilled} students` })}>
                Share backup link
              </Button>
              <button onClick={() => setDrop(false)} className="min-h-11 rounded-pill px-3 text-sm font-bold hover:bg-white/40">
                I am back
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <div className="relative aspect-video overflow-hidden rounded-card bg-ink">
            <video ref={main} autoPlay muted playsInline className={`h-full w-full object-contain ${screen ? "" : "-scale-x-100"} ${cam.stream || screen ? "" : "hidden"}`} />
            {!cam.stream && !screen && (
              <div className="absolute inset-0 grid place-items-center text-center text-white">
                <div>
                  <Avatar seed={ME.avatarSeed} size={96} ring={false} />
                  <p className="mt-3 font-bold">{cam.error ? "Camera is off" : "Waiting for your feed…"}</p>
                  <p className="text-sm text-white/60">{cam.error ? "Using OBS? Your OBS feed shows here once it arrives." : "Allow camera access when the browser asks."}</p>
                </div>
              </div>
            )}
            {screen && cam.stream && (
              <motion.video drag dragMomentum={false} ref={pip} autoPlay muted playsInline className="absolute bottom-3 right-3 w-[28%] -scale-x-100 cursor-grab rounded-2xl ring-2 ring-white/60" />
            )}
            {screen && <span className="absolute left-3 top-3 rounded-pill bg-violet-deep px-3 py-1 text-xs font-extrabold text-white">Sharing your screen</span>}
            {muted && <span className="absolute right-3 top-3 rounded-pill bg-danger px-3 py-1 text-xs font-extrabold text-white">Mic muted</span>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button variant={muted ? "dark" : "ghost"} onClick={() => setMuted(!muted)} aria-pressed={muted}>
              {muted ? "Unmute mic" : "Mute mic"}
            </Button>
            <Button variant={screen ? "dark" : "ghost"} onClick={toggleScreen}>
              {screen ? "Back to camera" : "Share screen or window"}
            </Button>
            <Button variant="ghost" onClick={switchCam}>
              <VideoIcon width={16} height={16} /> Switch camera
            </Button>
            <Button variant="ghost" className="lg:hidden" onClick={() => setSheet(true)}>
              Class tools {hands.some((h) => !h.done) && <span className="h-2 w-2 rounded-full bg-live" />}
            </Button>
            <button onClick={() => setDrop(true)} className="ml-auto min-h-11 rounded-pill px-3 text-xs font-semibold text-muted hover:text-ink">
              Simulate a drop
            </button>
          </div>
        </div>

        <aside className="wob hidden h-[calc(100dvh-9rem)] min-h-[520px] rounded-card p-4 lg:sticky lg:top-6 lg:block">
          <Glass most={32} />
          {panelBody}
        </aside>
      </div>

      {/* mobile: tools in a bottom sheet */}
      <AnimatePresence>
        {sheet && (
          <>
            <motion.div className="fixed inset-0 z-[70] bg-ink/40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(false)} />
            <motion.div
              role="dialog"
              aria-label="Class tools"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.5 }}
              onDragEnd={(_, i) => i.offset.y > 100 && setSheet(false)}
              className="pb-safe fixed inset-x-0 bottom-0 z-[80] flex h-[78dvh] flex-col rounded-t-[32px] bg-app p-4 lg:hidden"
            >
              <span aria-hidden className="mx-auto mb-3 h-1.5 w-12 rounded-pill bg-ink/15" />
              <button onClick={() => setSheet(false)} aria-label="Close" className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5">
                <CloseIcon width={18} height={18} />
              </button>
              {panelBody}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <Dialog open={ending} onClose={() => setEnding(false)} title="End the class for everyone?">
        <p className="text-muted">The stream stops and the recording is saved. Students see the class-ended screen.</p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setEnding(false)}>
            Keep teaching
          </Button>
          <Button className="!bg-live !text-white" onClick={end}>
            End class
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

/* ───────── chat with pin, delete, mute, slow mode ───────── */
function ChatPanel({ msgs, setMsgs, muted, setMuted, slow, setSlow }: { msgs: Msg[]; setMsgs: (f: (m: Msg[]) => Msg[]) => void; muted: string[]; setMuted: (m: string[]) => void; slow: boolean; setSlow: (v: boolean) => void }) {
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const pinned = msgs.find((m) => m.pinned);
  const shown = msgs.filter((m) => !muted.includes(m.who));
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [msgs.length]);
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setMsgs((m) => [...m, { id: Date.now(), who: "You", seed: ME.avatarSeed, text: draft.trim() }]);
    setDraft("");
  };
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between rounded-2xl bg-white px-3 py-2 text-sm">
        <span>
          <b>Slow mode</b> <span className="text-muted">· 1 message per 30 s</span>
        </span>
        <Toggle on={slow} label="Slow mode" onChange={() => setSlow(!slow)} />
      </div>
      {pinned && (
        <p className="mt-2 rounded-2xl border-[1.5px] border-brand/50 bg-brand-soft p-2.5 text-sm">
          📌 <b>{pinned.who}:</b> {pinned.text}
        </p>
      )}
      <ul className="mt-2 flex-1 space-y-1.5" aria-live="polite">
        <AnimatePresence initial={false}>
          {shown.map((m) => (
            <motion.li key={m.id} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} className="group flex items-start gap-2 rounded-2xl bg-white p-2 text-sm">
              <Avatar seed={m.seed} size={26} ring={false} />
              <span className="min-w-0 flex-1">
                <b className="text-xs text-violet-deep">{m.who}</b> {m.text}
              </span>
              {m.who !== "You" && (
                <span className="flex shrink-0 gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <button onClick={() => setMsgs((list) => list.map((x) => ({ ...x, pinned: x.id === m.id ? !x.pinned : false })))} aria-label="Pin message" className="grid h-8 w-8 place-items-center rounded-full text-xs hover:bg-ink/5">
                    📌
                  </button>
                  <button onClick={() => setMsgs((list) => list.filter((x) => x.id !== m.id))} aria-label="Delete message" className="grid h-8 w-8 place-items-center rounded-full hover:bg-danger/10 hover:text-danger">
                    <CloseIcon width={12} height={12} />
                  </button>
                  <button onClick={() => setMuted([...muted, m.who])} aria-label={`Mute ${m.who}`} className="h-8 rounded-full px-2 text-[11px] font-bold hover:bg-ink/5">
                    Mute
                  </button>
                </span>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
        <div ref={end} />
      </ul>
      {muted.length > 0 && (
        <p className="mt-2 text-xs text-muted">
          Muted: {muted.join(", ")}{" "}
          <button onClick={() => setMuted([])} className="font-bold underline">
            Unmute all
          </button>
        </p>
      )}
      <form onSubmit={send} className="mt-2 flex gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Message the class</span>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Message the class" className="h-11 w-full rounded-pill border-[1.5px] border-line bg-white px-4 text-sm outline-none focus:border-brand" />
        </label>
        <button type="submit" aria-label="Send" disabled={!draft.trim()} className="grid h-11 w-11 place-items-center rounded-full bg-ink text-white disabled:opacity-40"><Liquid />
          <ArrowRight width={16} height={16} />
        </button>
      </form>
    </div>
  );
}

function HandsPanel({ hands, setHands }: { hands: Hand[]; setHands: (h: Hand[]) => void }) {
  const open = hands.filter((h) => !h.done);
  return (
    <div>
      <p className="text-sm text-muted">Students who raised a hand, in order. Answer on air, then mark answered.</p>
      {open.length ? (
        <ul className="mt-3 space-y-2">
          <AnimatePresence>
            {open.map((h, i) => (
              <motion.li key={h.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, x: 40 }} className="flex items-center gap-3 rounded-2xl bg-white p-2.5">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-xs font-extrabold">{i + 1}</span>
                <Avatar seed={h.seed} size={32} ring={false} />
                <span className="min-w-0 flex-1 truncate text-sm font-bold">✋ {h.name}</span>
                <button onClick={() => setHands(hands.map((x) => (x.id === h.id ? { ...x, done: true } : x)))} className="min-h-10 rounded-pill bg-ink px-3 text-xs font-bold text-white"><Liquid />
                  Answered
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <p className="mt-4 rounded-2xl bg-white p-4 text-center text-sm text-muted">No hands raised right now</p>
      )}
      {hands.some((h) => h.done) && <p className="mt-3 text-xs text-muted">{hands.filter((h) => h.done).length} answered this class</p>}
    </div>
  );
}

function PollPanel({ poll, setPoll }: { poll: Poll; setPoll: (p: Poll | ((p: Poll) => Poll)) => void }) {
  const toast = useToast();
  const total = poll.votes.reduce((a, b) => a + b, 0) || 1;
  const valid = poll.q.trim().length >= 5 && poll.options.filter((o) => o.trim()).length >= 2;
  if (poll.state === "draft")
    return (
      <div className="space-y-3">
        <Field label="Question" value={poll.q} onChange={(e) => setPoll({ ...poll, q: e.target.value })} placeholder="e.g. Time complexity of 0/1 knapsack?" />
        {poll.options.map((o, i) => (
          <div key={i} className="flex gap-2">
            <Field className="min-w-0 flex-1" label={`Option ${i + 1}`} value={o} onChange={(e) => setPoll({ ...poll, options: poll.options.map((x, j) => (j === i ? e.target.value : x)) })} />
            {poll.options.length > 2 && (
              <button onClick={() => setPoll({ ...poll, options: poll.options.filter((_, j) => j !== i), votes: poll.votes.filter((_, j) => j !== i) })} aria-label={`Remove option ${i + 1}`} className="mt-7 grid h-12 w-12 place-items-center rounded-full hover:bg-ink/5">
                <CloseIcon width={14} height={14} />
              </button>
            )}
          </div>
        ))}
        {poll.options.length < 4 && (
          <button onClick={() => setPoll({ ...poll, options: [...poll.options, ""], votes: [...poll.votes, 0] })} className="min-h-11 rounded-pill px-3 text-sm font-bold text-brand-deep hover:bg-brand-soft">
            + Add option
          </button>
        )}
        <Button className="w-full" disabled={!valid} onClick={() => (setPoll({ ...poll, options: poll.options.filter((o) => o.trim()), state: "open" }), toast({ tone: "success", text: "Poll launched to students" }))}>
          Launch poll
        </Button>
      </div>
    );
  return (
    <div>
      <div className="flex items-center justify-between">
        <Chip tone={poll.state === "open" ? "mint" : "muted"}>{poll.state === "open" ? "Live" : "Closed"}</Chip>
        <span className="text-xs font-bold text-muted">{poll.votes.reduce((a, b) => a + b, 0)} votes</span>
      </div>
      <p className="mt-2 font-bold">{poll.q}</p>
      <ul className="mt-3 space-y-2">
        {poll.options.map((o, i) => (
          <li key={i} className="relative overflow-hidden rounded-xl bg-white p-3 text-sm font-semibold">
            <motion.span className="absolute inset-y-0 left-0 bg-violet-soft" animate={{ width: `${(poll.votes[i] / total) * 100}%` }} />
            <span className="relative flex justify-between">
              {o} <b className="tabular-nums">{Math.round((poll.votes[i] / total) * 100)}%</b>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center justify-between rounded-2xl bg-white px-3 py-2 text-sm">
        Show results to students
        <Toggle on={poll.showResults} label="Show results to students" onChange={() => setPoll({ ...poll, showResults: !poll.showResults })} />
      </div>
      <div className="mt-3 flex gap-2">
        {poll.state === "open" ? (
          <Button variant="dark" className="flex-1" onClick={() => setPoll({ ...poll, state: "closed" })}>
            Close poll
          </Button>
        ) : (
          <Button variant="ghost" className="flex-1" onClick={() => setPoll({ q: "", options: ["", ""], votes: [0, 0], state: "draft", showResults: true })}>
            New poll
          </Button>
        )}
      </div>
    </div>
  );
}

function ResourcesPanel({ list, onAdd }: { list: string[]; onAdd: (r: string) => void }) {
  const toast = useToast();
  const [v, setV] = useState("");
  const [err, setErr] = useState("");
  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!/^https:\/\/\S+\.\S+/.test(v)) return setErr("Paste a full https:// link");
          onAdd(v);
          setV("");
          toast({ tone: "success", text: "Pushed to every student's Resources panel" });
        }}
      >
        <Field label="Push a link to students" type="url" placeholder="https://" value={v} onChange={(e) => (setV(e.target.value), setErr(""))} error={err} />
        <Button type="submit" className="mt-2 w-full">
          Push now
        </Button>
      </form>
      <p className="mt-3 text-xs text-muted">Files from this batch&apos;s Materials tab are already visible to students.</p>
      <ul className="mt-3 space-y-1.5">
        {list.map((r) => (
          <li key={r} className="flex items-center gap-2 truncate rounded-xl bg-white p-2.5 text-sm">
            <CheckIcon width={14} height={14} className="shrink-0 text-success" /> <span className="truncate">{r}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────── after the class ───────── */
function Ended({ s, batchName, attended, total, elapsed }: { s: TSession; batchName: string; attended: number; total: number; elapsed: number }) {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setPct((p) => Math.min(100, p + 4)), 250);
    return () => clearInterval(t);
  }, []);
  const b = getTBatch(s.batchId)!;
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-xl pt-6 text-center">
      <motion.p initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 12 }} className="text-6xl" aria-hidden>
        🎉
      </motion.p>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight">Class done. Great session!</h1>
      <p className="mt-2 text-muted">
        {batchCourse(b).title} · {batchName} · {clock(elapsed)} · {attended} of {total} attended
      </p>
      <div className="wob relative mt-6 rounded-card p-5 text-left">
        <Glass most={32} />
        <p className="flex items-center justify-between text-sm font-bold">
          {pct < 100 ? "Recording is being processed" : "Recording is ready"}
          <span className="tabular-nums text-muted">{pct}%</span>
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-pill bg-ink/8">
          <motion.div className={`h-full rounded-pill ${pct < 100 ? "bg-violet" : "bg-success"}`} animate={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted">Students are notified when it is ready to watch.</p>
      </div>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <Link href={`/tutor/assignments?new=${b.id}`} className="inline-flex min-h-12 items-center justify-center rounded-pill bg-press px-6 font-bold text-white"><Liquid />
          Post homework
        </Link>
        <Link href={`/tutor/batches/${b.id}`} className="inline-flex min-h-12 items-center justify-center rounded-pill border-[1.5px] border-line px-6 font-bold hover:bg-white">
          Back to batch
        </Link>
      </div>
    </motion.div>
  );
}
