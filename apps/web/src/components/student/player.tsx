"use client";

/* S-06 Recording player. The real stream is a short-lived signed HLS link from the video host;
   here playback is simulated so every control can be tried. No download is offered. */

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { student } from "@/lib/data";
import { chapters, clock, courseById, materials, recordings, type Recording } from "@/lib/student";
import { useStored } from "@/lib/use-now";
import { ArrowRight, BookIcon, CheckIcon, ClockIcon, CloseIcon, ExternalIcon, PlayIcon, SettingsIcon, SparkIcon, StarIcon } from "../icons";
import { Button, useToast } from "../kit";
import { Avatar } from "../ui";
import { TUTORS } from "@/lib/catalog";
import { KindIcon, Panel } from "./kit";
import { useWatchProgress } from "./recordings";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const QUALITIES = ["Auto", "1080p", "720p", "480p", "360p"];
type Note = { at: number; text: string; id: number };

export function RecordingPlayer({ rec }: { rec: Recording }) {
  const toast = useToast();
  const [pos, setPos] = useWatchProgress();
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState("Auto");
  const [menu, setMenu] = useState<null | "speed" | "quality">(null);
  const [mini, setMini] = useState(false);
  const [notes, setNotes] = useStored<Note[]>(`notes-${rec.id}`, []);
  const [bookmarks, setBookmarks] = useStored<string[]>("bookmarks", []);
  const [draft, setDraft] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const resumed = useRef(false);

  const course = courseById(rec.courseId)!;
  const tutor = TUTORS.find((x) => x.name === course.tutor);
  const chs = chapters(rec);
  const chapterIdx = chs.findLastIndex((c) => t >= c.at);
  const list = recordings.filter((r) => r.courseId === rec.courseId);
  const next = list.find((r) => r.n === rec.n + 1);
  const related = materials.filter((m) => m.courseId === rec.courseId).slice(0, 3);
  const saved = bookmarks.includes(rec.id);

  // resume where I stopped
  useEffect(() => {
    if (resumed.current || pos[rec.id] === undefined) return;
    resumed.current = true;
    const at = pos[rec.id];
    if (at > 30 && at < rec.secs - 30) {
      const tm = setTimeout(() => {
        setT(at);
        toast({ tone: "info", text: `Resumed from ${clock(at)}`, action: { label: "Start over", run: () => setT(0) } });
      }, 0);
      return () => clearTimeout(tm);
    }
  }, [pos, rec.id, rec.secs, toast]);

  // simulated playback clock
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setT((x) => Math.min(rec.secs, x + speed)), 1000);
    return () => clearInterval(id);
  }, [playing, speed, rec.secs]);

  // save position every few seconds while playing (the API keeps this per user)
  useEffect(() => {
    if (!playing || Math.floor(t) % 5) return;
    setPos((p) => ({ ...p, [rec.id]: t }));
  }, [t, playing, rec.id, setPos]);

  useEffect(() => {
    if (t >= rec.secs && playing) {
      const tm = setTimeout(() => setPlaying(false), 0);
      return () => clearTimeout(tm);
    }
  }, [t, rec.secs, playing]);

  const seek = useCallback((to: number) => setT(Math.max(0, Math.min(rec.secs, to))), [rec.secs]);
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.());

  // keyboard: space/k play, ← → 10s, f fullscreen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === " " || e.key === "k") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === "ArrowRight") seek(t + 10);
      else if (e.key === "ArrowLeft") seek(t - 10);
      else if (e.key === "f") fullscreen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (rec.processing) {
    return (
      <Panel className="grid place-items-center py-16 text-center">
        <motion.span animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }} className="grid h-16 w-16 place-items-center rounded-full bg-butter">
          <ClockIcon width={28} height={28} />
        </motion.span>
        <p className="mt-4 text-xl font-extrabold">Ready in a few minutes</p>
        <p className="mt-1 max-w-sm text-sm text-muted">We are processing this class recording. We will send you a notification the moment it is ready.</p>
        <Link href="/dashboard/recordings" className="mt-5 font-bold text-brand-deep underline underline-offset-2">
          Back to recordings
        </Link>
      </Panel>
    );
  }

  const player = (
    <div
      ref={box}
      onContextMenu={(e) => e.preventDefault()}
      className={`group/p relative isolate select-none overflow-hidden bg-ink text-white ${mini ? "rounded-[22px]" : "rounded-card"} aspect-video`}
    >
      {/* "video": the current chapter as a whiteboard slide */}
      <AnimatePresence mode="wait">
        <motion.div
          key={chapterIdx}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="absolute inset-[6%] -z-10 flex flex-col justify-center rounded-[18px] bg-white/[0.04] p-[5%]"
        >
          <p className="text-[clamp(0.6rem,1.4vw,0.85rem)] font-bold uppercase tracking-wider text-brand">{course.title}</p>
          <p className="mt-2 text-[clamp(1rem,3vw,2rem)] font-extrabold leading-tight">{chs[Math.max(0, chapterIdx)].title}</p>
          <div className="mt-4 hidden space-y-2 font-mono text-[clamp(0.6rem,1.2vw,0.8rem)] text-white/50 sm:block">
            <p>
              <span className="text-violet">function</span> solve(input) {"{"}
            </p>
            <p className="pl-6">{"// " + rec.title.toLowerCase()}</p>
            <p>{"}"}</p>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* tutor camera bubble */}
      {tutor && (
        <span className="absolute right-[4%] top-[6%] rounded-full ring-2 ring-white/40">
          <Avatar seed={tutor.avatarSeed} size={mini ? 36 : 64} ring={false} />
        </span>
      )}

      {/* moving watermark: name + masked phone */}
      <Watermark />

      {/* big play button */}
      <AnimatePresence>
        {!playing && (
          <motion.button
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.4 }}
            onClick={() => setPlaying(true)}
            aria-label="Play"
            className="absolute left-1/2 top-1/2 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand text-ink shadow-[0_0_0_12px_rgb(255_163_108/0.25)]"
          >
            <PlayIcon width={28} height={28} className="translate-x-[2px]" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* controls */}
      <div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 to-transparent px-3 pb-2 pt-10 transition-opacity duration-300 sm:px-4 ${playing ? "opacity-0 focus-within:opacity-100 group-hover/p:opacity-100" : "opacity-100"}`}>
        <Seek t={t} total={rec.secs} chapters={chs.map((c) => c.at)} onSeek={seek} />
        <div className="mt-1 flex items-center gap-1 text-sm">
          <CtrlBtn label={playing ? "Pause" : "Play"} onClick={() => setPlaying(!playing)}>
            {playing ? <PauseGlyph /> : <PlayIcon width={18} height={18} />}
          </CtrlBtn>
          <CtrlBtn label="Back 10 seconds" onClick={() => seek(t - 10)}>
            <span className="text-xs font-extrabold">−10</span>
          </CtrlBtn>
          <CtrlBtn label="Forward 10 seconds" onClick={() => seek(t + 10)}>
            <span className="text-xs font-extrabold">+10</span>
          </CtrlBtn>
          <span className="ml-1 text-xs font-semibold tabular-nums text-white/80">
            {clock(t)} / {clock(rec.secs)}
          </span>
          <span className="ml-auto" />
          {!mini && (
            <>
              <Menu label={`Speed ${speed}x`} open={menu === "speed"} onToggle={() => setMenu(menu === "speed" ? null : "speed")} items={SPEEDS.map((s) => ({ label: `${s}x`, on: s === speed, pick: () => setSpeed(s) }))} onClose={() => setMenu(null)}>
                <span className="text-xs font-extrabold">{speed}x</span>
              </Menu>
              <Menu label={`Quality ${quality}`} open={menu === "quality"} onToggle={() => setMenu(menu === "quality" ? null : "quality")} items={QUALITIES.map((q) => ({ label: q, on: q === quality, pick: () => setQuality(q) }))} onClose={() => setMenu(null)}>
                <SettingsIcon width={18} height={18} />
              </Menu>
            </>
          )}
          <CtrlBtn label={mini ? "Close picture in picture" : "Picture in picture"} onClick={() => setMini(!mini)}>
            {mini ? <CloseIcon width={18} height={18} /> : <PipGlyph />}
          </CtrlBtn>
          {!mini && (
            <CtrlBtn label="Full screen" onClick={fullscreen}>
              <FullGlyph />
            </CtrlBtn>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-5">
        {/* keep the space when the player floats */}
        <div className="relative aspect-video">
          <AnimatePresence initial={false}>
            {mini ? (
              <motion.div
                key="mini"
                layoutId="player"
                className="fixed bottom-28 right-4 z-50 w-[min(320px,80vw)] shadow-lift lg:bottom-6"
                drag
                dragMomentum={false}
              >
                {player}
              </motion.div>
            ) : (
              <motion.div key="full" layoutId="player" className="absolute inset-0">
                {player}
              </motion.div>
            )}
          </AnimatePresence>
          {mini && (
            <div className="grid h-full place-items-center rounded-card border-[1.5px] border-dashed border-ink/15 text-sm text-muted">Playing in the corner · drag it anywhere</div>
          )}
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-deep">
              Class {String(rec.n).padStart(2, "0")} · {rec.module}
            </p>
            <h1 className="mt-1 text-[clamp(1.5rem,1.2rem+1.2vw,2.1rem)] font-extrabold leading-tight tracking-tight">{rec.title}</h1>
            <p className="mt-1 text-sm text-muted">
              {course.title} · with {course.tutor} · {rec.daysAgo === 1 ? "yesterday" : `${rec.daysAgo} days ago`}
            </p>
          </div>
          <div className="flex gap-2">
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setBookmarks(saved ? bookmarks.filter((b) => b !== rec.id) : [...bookmarks, rec.id])}
              aria-pressed={saved}
              className={`inline-flex min-h-12 items-center gap-2 rounded-pill border-[1.5px] px-4 text-sm font-bold transition-colors ${saved ? "border-butter bg-butter/50" : "border-line bg-white/70 hover:border-ink/30"}`}
            >
              <StarIcon width={16} height={16} className={saved ? "text-ink" : "text-muted"} /> {saved ? "Bookmarked" : "Bookmark"}
            </motion.button>
            {next && (
              <Link href={`/dashboard/recordings/${next.id}`} className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-ink px-5 text-sm font-bold text-white transition-transform hover:-translate-y-0.5">
                Next <ArrowRight width={16} height={16} />
              </Link>
            )}
          </div>
        </div>

        {/* AI summary (P1) */}
        <Panel aria-labelledby="ai-sum">
          <h2 id="ai-sum" className="flex items-center gap-2 text-lg font-extrabold">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-violet-soft text-violet-deep">
              <SparkIcon width={16} height={16} />
            </span>
            Class summary
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {[`What ${rec.title.toLowerCase()} is and when to reach for it`, "Two worked examples, with the dry run on the whiteboard", "The mistake most people make in interviews, and the fix", "Practice: 3 problems to try before the next class"].map((p) => (
              <li key={p} className="flex gap-2">
                <CheckIcon width={16} height={16} strokeWidth={3} className="mt-0.5 shrink-0 text-success" /> {p}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Written by AI from the class transcript. It can make mistakes.</p>
        </Panel>

        {/* notes */}
        <Panel aria-labelledby="notes">
          <h2 id="notes" className="text-lg font-extrabold">
            My notes
          </h2>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              setNotes([...notes, { at: Math.floor(t), text: draft.trim(), id: Date.now() }].sort((a, b) => a.at - b.at));
              setDraft("");
            }}
          >
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Note</span>
              <span className="absolute left-3 top-1/2 -translate-y-1/2 rounded-pill bg-ink px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">{clock(t)}</span>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a note at this moment"
                className="h-12 w-full rounded-pill border-[1.5px] border-line bg-white pl-20 pr-4 text-[15px] outline-none focus:border-brand focus:shadow-[0_0_0_4px_var(--color-brand-soft)]"
              />
            </label>
            <Button type="submit" variant="dark">
              Add
            </Button>
          </form>
          {notes.length ? (
            <ul className="mt-3 space-y-1.5">
              <AnimatePresence initial={false}>
                {notes.map((n) => (
                  <motion.li key={n.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="flex items-center gap-2 rounded-2xl bg-white p-1.5 pl-2">
                    <button onClick={() => seek(n.at)} className="min-h-9 rounded-pill bg-brand-soft px-2.5 text-xs font-bold tabular-nums text-brand-deep hover:bg-brand">
                      {clock(n.at)}
                    </button>
                    <span className="min-w-0 flex-1 text-sm">{n.text}</span>
                    <button
                      aria-label="Delete note"
                      onClick={() => {
                        const before = notes;
                        setNotes(notes.filter((x) => x.id !== n.id));
                        toast({ tone: "info", text: "Note deleted", action: { label: "Undo", run: () => setNotes(before) } });
                      }}
                      className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"
                    >
                      <CloseIcon width={15} height={15} />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted">Notes are saved with the time, so you can jump back to that moment.</p>
          )}
        </Panel>
      </div>

      <aside className="space-y-5">
        <Panel aria-labelledby="chapters">
          <h2 id="chapters" className="text-lg font-extrabold">
            Chapters
          </h2>
          <ol className="mt-3 space-y-1">
            {chs.map((c, i) => {
              const on = i === chapterIdx;
              return (
                <li key={c.at}>
                  <button onClick={() => seek(c.at)} className={`relative flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left text-sm transition-colors ${on ? "text-white" : "hover:bg-white"}`}>
                    {on && <motion.span layoutId="chapter-on" className="absolute inset-0 rounded-2xl bg-ink" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                    <span className={`relative w-12 shrink-0 text-xs font-bold tabular-nums ${on ? "text-brand" : "text-muted"}`}>{clock(c.at)}</span>
                    <span className="relative font-semibold">{c.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </Panel>

        <Panel aria-labelledby="rel">
          <h2 id="rel" className="text-lg font-extrabold">
            Class materials
          </h2>
          <ul className="mt-3 space-y-2">
            {related.map((m) => (
              <li key={m.id}>
                <Link href="/dashboard/materials" className="flex items-center gap-3 rounded-2xl p-1.5 hover:bg-white">
                  <KindIcon kind={m.kind} size={40} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{m.name}</span>
                  <ExternalIcon width={15} height={15} className="text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel aria-labelledby="up-next">
          <h2 id="up-next" className="flex items-center gap-2 text-lg font-extrabold">
            <BookIcon width={18} height={18} /> More from this course
          </h2>
          <ul className="mt-3 max-h-72 space-y-1 overflow-y-auto">
            {list.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/dashboard/recordings/${r.id}`}
                  aria-current={r.id === rec.id ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-2xl px-3 text-sm ${r.id === rec.id ? "bg-brand-soft font-bold" : "hover:bg-white"}`}
                >
                  <span className="w-6 text-xs font-bold tabular-nums text-muted">{String(r.n).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1 truncate">{r.title}</span>
                  <span className="text-xs tabular-nums text-muted">{clock(r.secs)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <p className="px-2 text-xs text-muted">Secure stream. The link refreshes on its own and downloads are turned off.</p>
      </aside>
    </div>
  );
}

function Seek({ t, total, chapters: marks, onSeek }: { t: number; total: number; chapters: number[]; onSeek: (v: number) => void }) {
  return (
    <div className="group/s relative flex h-5 items-center">
      <div className="absolute inset-x-0 h-1 rounded-pill bg-white/20 transition-[height] group-hover/s:h-1.5">
        <div className="h-full rounded-pill bg-brand" style={{ width: `${(t / total) * 100}%` }} />
      </div>
      {marks.slice(1).map((m) => (
        <span key={m} aria-hidden className="absolute h-2 w-0.5 bg-ink/70" style={{ left: `${(m / total) * 100}%` }} />
      ))}
      <input
        type="range"
        min={0}
        max={total}
        step={1}
        value={t}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Seek"
        aria-valuetext={clock(t)}
        className="absolute inset-0 w-full cursor-pointer opacity-0"
      />
      <span aria-hidden className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-white shadow" style={{ left: `${(t / total) * 100}%` }} />
    </div>
  );
}

function CtrlBtn({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="grid h-10 min-w-10 place-items-center rounded-full px-1 text-white transition-colors hover:bg-white/15">
      {children}
    </button>
  );
}

function Menu({ label, open, onToggle, onClose, items, children }: { label: string; open: boolean; onToggle: () => void; onClose: () => void; items: { label: string; on: boolean; pick: () => void }[]; children: ReactNode }) {
  return (
    <div className="relative">
      <CtrlBtn label={label} onClick={onToggle}>
        {children}
      </CtrlBtn>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            className="absolute bottom-12 right-0 z-10 min-w-28 rounded-2xl bg-ink p-1 shadow-lift ring-1 ring-white/10"
            role="menu"
          >
            {items.map((it) => (
              <li key={it.label}>
                <button
                  role="menuitemradio"
                  aria-checked={it.on}
                  onClick={() => {
                    it.pick();
                    onClose();
                  }}
                  className={`flex min-h-9 w-full items-center justify-between gap-3 rounded-xl px-3 text-sm font-semibold ${it.on ? "bg-white/10 text-brand" : "hover:bg-white/5"}`}
                >
                  {it.label} {it.on && <CheckIcon width={14} height={14} strokeWidth={3} />}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Name + masked phone that hops around, so screen recordings can be traced */
function Watermark() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => x + 1), 7000);
    return () => clearInterval(id);
  }, []);
  const spots = [
    ["12%", "70%"],
    ["60%", "20%"],
    ["30%", "40%"],
    ["70%", "65%"],
  ];
  const [left, top] = spots[i % spots.length];
  return (
    <motion.span aria-hidden animate={{ left, top }} transition={{ duration: 1.2, ease: "easeInOut" }} className="pointer-events-none absolute z-10 text-[11px] font-bold text-white/25">
      {student.fullName} · 98•••••210
    </motion.span>
  );
}

const PauseGlyph = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill="currentColor">
    <rect x="6" y="5" width="4" height="14" rx="1.5" />
    <rect x="14" y="5" width="4" height="14" rx="1.5" />
  </svg>
);
const PipGlyph = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <rect x="12" y="11" width="7" height="6" rx="1.5" fill="currentColor" />
  </svg>
);
const FullGlyph = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" />
  </svg>
);
