"use client";

/* Ask the AI. One black stage: the sentence you send breaks into grains, the grains gather into the agent,
   and the answer leaves the agent grain by grain. */

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ongoingCourses, student } from "@/lib/data";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { AI_DAILY_LIMIT, shortCourse } from "@/lib/student";
import { useStored } from "@/lib/use-now";
import { ArrowRight, CloseIcon, PlusIcon, ThumbIcon, VoiceIcon } from "../../icons";
import { useToast } from "../../kit";
import { createAgent, type Agent, type AgentState, type Spot } from "./agent";
import { answerFor, type Answer } from "./answers";
import { dictate } from "./dictation";
import { createFlights, FLIGHT } from "./flights";
import { sentencePoints } from "./letters";
import { createMound } from "./mound";

type Turn = Answer & { id: number; q: string; image?: string; vote?: "up" | "down" };
type Place = "middle" | "aside";

const ASKS = ["Explain LCA in a binary tree", "When do I use a sliding window?", "Shortcut for successive percentage change"];
const DOING: Partial<Record<AgentState, string>> = {
  thinking: "Thinking",
  research: "Searching your class notes",
  review: "Going through the code from class",
  analyse: "Working out the numbers",
  reading: "Reading your screenshot",
  speaking: "Answering",
  streaming: "Writing the code",
  error: "That is outside your courses",
};
const VOICE_HIGH = 168;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Where the agent stands: in the middle while it works; beside the answer, or above it on a narrow stage. */
function spotOf(place: Place, w: number, h: number): Spot {
  if (place === "middle") {
    const unit = Math.min(h * 0.33, w * 0.42);
    return { cx: w / 2, cy: h * 0.5, unit };
  }
  if (w >= 820) return { cx: w * 0.27, cy: h * 0.52, unit: Math.min(h * 0.33, w * 0.23) };
  const unit = h * 0.135;
  return { cx: w / 2, cy: 72 + unit * 1.3, unit };
}

export function DoubtAi({ onTutor }: { onTutor: (question: string) => void }) {
  const toast = useToast();
  const [course, setCourse] = useState(ongoingCourses[0].id);
  const [used, setUsed] = useStored("ai-used", 8);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [image, setImage] = useState<string>();
  /** What the agent is busy with, from sending to the last word. */
  const [busy, setBusy] = useState<AgentState | null>(null);
  const [upset, setUpset] = useState(false);
  const [focused, setFocused] = useState(false);
  const [asleep, setAsleep] = useState(false);
  const [heard, setHeard] = useState<string[] | null>(null);
  const left = Math.max(0, AI_DAILY_LIMIT - used);
  const voice = heard !== null;
  const met = turns.length > 0;
  const state: AgentState = upset ? "error" : voice ? "voice" : (busy ?? (focused || draft ? "listening" : asleep || (met && !left) ? "asleep" : "idle"));

  const stage = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLCanvasElement>(null);
  const air = useRef<HTMLCanvasElement>(null);
  const hill = useRef<HTMLCanvasElement>(null);
  const talk = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const agent = useRef<Agent | null>(null);
  const flights = useRef<ReturnType<typeof createFlights> | null>(null);
  const mound = useRef<ReturnType<typeof createMound> | null>(null);
  const mic = useRef<ReturnType<typeof dictate>>(null);
  const place = useRef<Place>("middle");
  const loud = useRef(0);
  /** From sending to the answer. */
  const work = useRef<gsap.core.Timeline | null>(null);

  /* ── The two canvases ── */
  useEffect(() => {
    const el = stage.current!;
    const a = (agent.current = createAgent(figure.current!, calm(), loud));
    const f = (flights.current = createFlights(air.current!));
    const size = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = el;
      a?.place(w, h, spotOf(place.current, w, h));
      f.resize(w, h);
    });
    size.observe(el);
    return () => {
      size.disconnect();
      work.current?.kill();
      a?.destroy();
      f.stop();
      mic.current?.cancel();
      mound.current?.destroy();
    };
  }, []);

  useEffect(() => agent.current?.setState(state), [state]);

  // left alone for a while, it nods off
  useEffect(() => {
    if (!met || state !== "idle") return;
    const t = setTimeout(() => setAsleep(true), 45_000);
    return () => clearTimeout(t);
  }, [met, state]);

  const stand = (next: Place) => {
    const { clientWidth: w, clientHeight: h } = stage.current!;
    place.current = next;
    agent.current?.place(w, h, spotOf(next, w, h));
  };

  useGSAP(
    () => {
      if (calm()) return;
      const split = SplitText.create("[data-hello]", { type: "words", mask: "words" });
      gsap.set(split.masks, { paddingBottom: "0.16em", marginBottom: "-0.16em" });
      gsap
        .timeline()
        .from(split.words, { yPercent: 115, duration: 1, stagger: 0.08 }, 0.2)
        .from("[data-ask]", { autoAlpha: 0, y: 18, stagger: 0.07, clearProps: "all" }, 0.7)
        .from(bar.current, { autoAlpha: 0, y: 40, clearProps: "all" }, 0.5);
    },
    { scope: stage },
  );

  /* ── Asking ── */
  const complain = (text: string) => {
    toast({ tone: "error", text });
    setUpset(true);
    setTimeout(() => setUpset(false), 1800);
  };

  const ask = (text: string, from: HTMLElement) => {
    const q = text.trim();
    if (!q || busy || voice) return;
    if (!left) return complain("You have used today's questions. They reset at midnight.");
    const answer = answerFor(q, course);
    const refused = answer.work === "error";
    const show = () => {
      setTurns((all) => [...all, { ...answer, id: all.length, q, image }]);
      setBusy("speaking");
    };
    const origin = stage.current!.getBoundingClientRect();
    const { clientWidth: w, clientHeight: h } = stage.current!;
    const letters = sentencePoints(q, from, origin, { cx: w / 2, cy: h * 0.42, w: Math.min(w * 0.84, 860), h: h * 0.4 });

    stand("middle");
    if (letters) agent.current?.spell(letters.from, letters.to);
    setDraft("");
    setImage(undefined);
    setBusy("thinking");
    field.current?.blur();
    if (!refused) setUsed(used + 1);

    const quick = calm();
    work.current = gsap
      .timeline()
      .to(["[data-hello-box]", talk.current], { autoAlpha: 0, y: -16, duration: quick ? 0 : 0.35, ease: "power2.in" }, 0)
      .call(() => agent.current?.gather(), undefined, quick ? 0 : 1.6)
      .call(() => setBusy(image ? "reading" : answer.work), undefined, quick ? 0.6 : 3.5)
      .call(show, undefined, quick ? 1.2 : refused ? 4.8 : 5.4);
  };

  /* ── Answering: every word is carried from the agent to its place ── */
  useGSAP(
    () => {
      const turn = talk.current?.querySelector<HTMLElement>("[data-turn]:last-child");
      if (!turn) return;
      stand("aside");
      gsap.set(talk.current, { autoAlpha: 1, y: 0 });
      talk.current!.scrollTop = turn.offsetTop;
      if (calm()) return setBusy(null);

      const from = (): [number, number] => {
        const o = stage.current!.getBoundingClientRect();
        const { cx, cy, unit } = spotOf("aside", o.width, o.height);
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random());
        return [o.left + cx + Math.cos(a) * r * unit * 0.36, o.top + cy - unit * (0.5 + Math.sin(a) * r * 0.5)];
      };
      // when the answer is longer than the room it has, go down with its words
      const follow = (el: Element) => {
        const over = el.getBoundingClientRect().bottom - talk.current!.getBoundingClientRect().bottom + 48;
        if (over > 0) gsap.to(talk.current, { scrollTop: `+=${over}`, duration: 0.4, ease: "power2.out" });
      };
      const after = turn.querySelector("[data-after]")!;
      const tl = gsap.timeline();
      tl.from(turn.querySelector("[data-q]"), { autoAlpha: 0, y: 12, duration: 0.6 }, 0.3);
      let at = 0.9;
      turn.querySelectorAll<HTMLElement>("[data-word]").forEach((word) => {
        const line = word.dataset.word === "line";
        if (line && word.dataset.first) tl.call(() => setBusy("streaming"), undefined, at).from(word.closest("[data-code]"), { autoAlpha: 0, y: 14, duration: 0.6 }, at);
        tl.call(() => {
          follow(word);
          flights.current?.launch(word, from);
        }, undefined, at);
        tl.fromTo(word, { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.5, clearProps: "filter" }, at + FLIGHT * 0.8);
        at += line ? 0.2 : 0.055;
      });
      tl.call(() => follow(after)).from(after, { autoAlpha: 0, y: 10, duration: 0.6 }).call(() => setBusy(null), undefined, "<");
    },
    { scope: stage, dependencies: [turns.length] },
  );

  /* ── Speaking to it ── */
  const listen = () => {
    if (busy) return;
    if (voice) return mic.current?.stop();
    let text = "";
    let problem = "";
    const session = dictate({
      text: (t) => setHeard((text = t).split(" ").filter(Boolean)),
      talking: (yes) => {
        mound.current?.rise(yes ? 1 : 0.4, 0.6);
        gsap.to(loud, { current: yes ? 0.65 : 0.15, duration: 0.4 });
      },
      error: (kind) => (problem = kind),
      end: () => {
        mic.current = null;
        setHeard(null);
        if (text) {
          setDraft((d) => `${d} ${text}`.trim());
          setTimeout(() => field.current?.focus(), 350);
        } else if (problem !== "aborted") complain(problem === "not-allowed" ? "Allow the microphone in your browser to speak your doubt." : problem === "network" ? "Voice needs the internet. Check your connection." : "I did not hear anything. Try once more.");
      },
    });
    if (!session) return complain("This browser cannot listen. Please type your doubt.");
    mic.current = session;
    setHeard([]);
  };

  // the bar grows, the mound rises in it, and the agent comes to listen
  useEffect(() => {
    if (!voice) return;
    const box = bar.current!;
    const quick = calm();
    const low = box.offsetHeight;
    const m = (mound.current = createMound(hill.current!, quick));
    agent.current?.gather();
    gsap.to("[data-hello-box]", { autoAlpha: 0, duration: 0.3 });
    gsap.to(box, { height: VOICE_HIGH, duration: quick ? 0 : 0.7, ease: "power3.inOut", overwrite: true });
    m.rise(0.4, quick ? 0 : 1);
    loud.current = 0.15;
    return () => {
      gsap.killTweensOf(loud);
      loud.current = 0;
      m.destroy();
      gsap.to(box, { height: low, duration: quick ? 0 : 0.5, ease: "power3.inOut", clearProps: "height", overwrite: true });
    };
  }, [voice]);

  // each word heard leaves the mound for its place in the sentence
  const landed = useRef(0);
  useGSAP(
    () => {
      const words = gsap.utils.toArray<HTMLElement>("[data-heard]");
      const fresh = words.slice(landed.current);
      landed.current = words.length;
      if (!fresh.length || calm()) return;
      fresh[0].parentElement!.scrollTop = 1e4;
      fresh.forEach((w, i) => {
        gsap.delayedCall(i * 0.12, () => mound.current && flights.current?.launch(w, mound.current.top));
        gsap.fromTo(w, { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.45, delay: i * 0.12 + FLIGHT * 0.8 });
      });
    },
    { scope: stage, dependencies: [heard?.length ?? 0] },
  );

  const attach = (f?: File) => {
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) return toast({ tone: "error", text: "Screenshots up to 5 MB, please" });
    setImage(URL.createObjectURL(f));
  };
  const send = (e?: FormEvent) => {
    e?.preventDefault();
    if (field.current) ask(draft, field.current);
  };
  const doing = busy && DOING[busy];

  return (
    <div
      ref={stage}
      className="night relative isolate flex flex-col overflow-hidden"
      onPointerMove={(e) => {
        setAsleep(false);
        if (e.pointerType !== "mouse") return;
        const o = e.currentTarget.getBoundingClientRect();
        agent.current?.look(e.clientX - o.left, e.clientY - o.top, true);
      }}
      onPointerLeave={() => agent.current?.look(0, 0, false)}
    >
      <h1 className="sr-only">Doubts</h1>
      <canvas ref={figure} aria-hidden data-glass-skip="" className="pointer-events-none absolute inset-0 -z-10 h-full w-full" />

      <header className="flex items-center justify-between gap-2 p-3 sm:p-4">
        <div role="tablist" aria-label="Who to ask" className="night-pill flex shrink-0 whitespace-nowrap rounded-pill p-1 text-sm font-semibold">
          <button role="tab" aria-selected className="min-h-11 rounded-pill bg-white px-3 text-ink sm:px-4">Ask AI</button>
          <button role="tab" aria-selected={false} onClick={() => onTutor("")} className="min-h-11 rounded-pill px-3 text-white/80 transition-colors hover:text-white sm:px-4">Ask the tutor</button>
        </div>
        <select aria-label="Course" value={course} onChange={(e) => setCourse(e.target.value)} className="night-pill min-h-11 min-w-0 rounded-pill px-3 text-sm font-semibold sm:px-4">
          {ongoingCourses.map((c) => (
            <option key={c.id} value={c.id} className="bg-ink">{shortCourse(c.id)}</option>
          ))}
        </select>
      </header>

      {/* The talk: beside the agent on wide stages, under it on narrow ones */}
      <div className="@container relative min-h-0 flex-1">
        {!met && (
          <div data-hello-box className="absolute inset-0 grid place-content-center justify-items-center gap-8 px-5 text-center">
            <p data-hello className="max-w-[19ch] font-head text-[clamp(2rem,1.2rem+3.4vw,4rem)] font-bold leading-[1.05] tracking-tight">Stuck on something, {student.name}?</p>
            <div className="flex max-w-3xl flex-wrap justify-center gap-2">
              {ASKS.map((s) => (
                <button key={s} data-ask onClick={(e) => ask(s, e.currentTarget)} className="night-pill min-h-11 rounded-pill px-4 py-2 text-[15px] text-white/85">{s}</button>
              ))}
            </div>
          </div>
        )}
        <div ref={talk} aria-live="polite" tabIndex={met ? 0 : -1} aria-label="Answers" className="night-talk no-scrollbar invisible absolute inset-x-0 bottom-0 top-[32dvh] overflow-y-auto px-5 @min-[820px]:left-[52%] @min-[820px]:right-10 @min-[820px]:top-0 @min-[820px]:px-0">
          {turns.map((t) => (
            <article key={t.id} data-turn className="flex min-h-full flex-col justify-start py-10 @min-[820px]:justify-center">
              <div data-q>
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                {t.image && <img src={t.image} alt="Your screenshot" className="mb-3 max-h-32 rounded-2xl" />}
                <p className="text-[15px] text-white/65">{t.q}</p>
              </div>
              <p className="mt-3 max-w-[56ch] text-[clamp(1.0625rem,1rem+0.35vw,1.3125rem)] leading-[1.6]">
                {t.text.split(" ").map((w, i) => (
                  <span key={i}><span data-word="" className="inline-block">{w}</span> </span>
                ))}
              </p>
              {t.code && <Code code={t.code} />}
              <div data-after className="mt-5 flex flex-wrap items-center gap-2 text-sm text-white/75">
                {t.source && <span className="mr-1">From {t.source}</span>}
                {t.work !== "error" &&
                  (["up", "down"] as const).map((v) => (
                    <button key={v} aria-label={v === "up" ? "Helpful" : "Not helpful"} aria-pressed={t.vote === v} onClick={() => setTurns((all) => all.map((x) => (x.id === t.id ? { ...x, vote: v } : x)))} className="night-pill grid h-11 w-11 place-items-center rounded-full aria-pressed:!bg-white aria-pressed:text-ink">
                      <ThumbIcon width={17} height={17} className={v === "down" ? "rotate-180" : ""} />
                    </button>
                  ))}
                <button onClick={() => onTutor(t.q)} className="night-pill min-h-11 rounded-pill px-4 font-semibold text-white">Ask the tutor</button>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-[760px] px-4 pb-[calc(6.75rem+env(safe-area-inset-bottom))] lg:pb-7">
        <p role="status" className="mb-3 text-center text-[13px] text-white/80">
          {doing ? `${doing}${busy === "error" ? "" : "…"}` : voice ? "Tap the square when you are done" : left ? `${left === Infinity ? "Unlimited questions" : `${left} of ${AI_DAILY_LIMIT} questions left today`}. AI can make mistakes.` : "Your questions come back at midnight."}
        </p>
        <form ref={bar} onSubmit={send} data-voice={voice || undefined} className="night-bar relative flex min-h-16 items-end gap-1 overflow-hidden rounded-[32px] p-2">
          <label title="Attach a screenshot" className={`grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full transition-[background-color,opacity] hover:bg-white/15 has-focus-visible:outline-2 has-focus-visible:outline-white ${voice ? "invisible" : ""}`}>
            <PlusIcon width={20} height={20} />
            <span className="sr-only">Attach a screenshot</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(e) => {
                attach(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {image && !voice && (
            <button type="button" onClick={() => setImage(undefined)} aria-label="Remove screenshot" className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={image} alt="" className="h-full w-full object-cover" />
              <span className="absolute inset-0 grid place-items-center bg-ink/45"><CloseIcon width={16} height={16} /></span>
            </button>
          )}
          <textarea
            ref={field}
            aria-label="Your question"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              agent.current?.ripple(0.4);
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            rows={1}
            maxLength={1500}
            disabled={!left || voice}
            placeholder={left ? "Ask anything…" : "See you tomorrow"}
            className={`field-sizing-content max-h-36 min-h-12 min-w-0 flex-1 resize-none bg-transparent px-1 py-[11px] text-lg leading-[26px] outline-none ${voice ? "invisible" : ""}`}
          />
          <div className={`pointer-events-none absolute inset-0 ${voice ? "" : "invisible"}`}>
            <p className="no-scrollbar absolute inset-x-6 top-4 max-h-[52px] overflow-y-auto text-lg leading-[26px]">
              {heard?.length ? heard.map((w, i) => <span key={i}><span data-heard className="inline-block">{w}</span> </span>) : <span className="text-white/80">Listening…</span>}
            </p>
            <canvas ref={hill} aria-hidden data-glass-skip="" className="absolute bottom-0 left-1/2 h-[92px] w-[min(100%,440px)] -translate-x-1/2" />
          </div>
          {draft.trim() && !voice ? (
            <button type="submit" disabled={!!busy} aria-label="Send" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-brand-deep transition-[scale,opacity] hover:scale-105 active:scale-95 disabled:opacity-50">
              <ArrowRight width={20} height={20} className="-rotate-90" />
            </button>
          ) : (
            <button type="button" onClick={listen} disabled={!!busy || !left} aria-label={voice ? "Stop listening" : "Speak your doubt"} className={`relative grid h-12 w-12 shrink-0 place-items-center rounded-full transition-colors disabled:opacity-50 ${voice ? "bg-white text-brand-deep" : "hover:bg-white/15"}`}>
              {voice ? <span className="h-3.5 w-3.5 rounded-[3px] bg-current" /> : <VoiceIcon width={24} height={24} />}
            </button>
          )}
        </form>
      </div>
      <canvas ref={air} aria-hidden data-glass-skip="" className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
}

function Code({ code }: { code: string }) {
  const toast = useToast();
  return (
    <div data-code className="night-pill mt-5 rounded-3xl">
      <button
        onClick={() => {
          void navigator.clipboard?.writeText(code);
          toast({ tone: "success", text: "Code copied" });
        }}
        className="ml-auto block min-h-11 rounded-pill px-5 text-sm font-semibold text-white/80 hover:text-white"
      >
        Copy
      </button>
      <pre tabIndex={0} className="no-scrollbar overflow-x-auto px-5 pb-5 font-mono text-[13px] leading-[1.7] text-white/90">
        <code>
          {code.split("\n").map((l, i) => (
            <span key={i} data-word="line" data-first={i ? undefined : "yes"} className="block w-fit">{l || " "}</span>
          ))}
        </code>
      </pre>
    </div>
  );
}
