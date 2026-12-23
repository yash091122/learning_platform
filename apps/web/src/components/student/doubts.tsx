"use client";

/* S-15 Doubts. The AI answers come from the API (Claude, server side, grounded in the course
   notes, with per-user daily limits). Here answers are canned and streamed to show the UX. */

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ongoingCourses, student } from "@/lib/data";
import { AI_DAILY_LIMIT, courseTone, shortCourse, threads as seedThreads, type Thread } from "@/lib/student";
import { useStored } from "@/lib/use-now";
import { ArrowRight, BrainIcon, ChatIcon, CheckIcon, CloseIcon, SparkIcon, TargetIcon, UploadIcon } from "../icons";
import { Button, EmptyState, Field, SelectField, TextArea, useToast } from "../kit";
import { Avatar } from "../ui";
import { Chip, CourseTag, Panel, PillTabs } from "./kit";
import { Uploader, uploadsDone, type UpFile } from "./uploader";

const TABS = ["AI doubt solver", "Ask the tutor"] as const;
type Tab = (typeof TABS)[number];

export function Doubts() {
  const [tab, setTab] = useState<Tab>("AI doubt solver");
  const [escalated, setEscalated] = useState("");
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillTabs tabs={TABS} value={tab} onChange={setTab} label="Doubts" />
        <div className="flex gap-2">
          <Link href="/dashboard/interview" className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-white/70 px-4 text-sm font-bold hover:bg-white">
            <TargetIcon width={16} height={16} /> Mock interview
          </Link>
          <Link href="/dashboard/resume" className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-white/70 px-4 text-sm font-bold hover:bg-white">
            <SparkIcon width={16} height={16} /> Resume review
          </Link>
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }} className="mt-5">
          {tab === "AI doubt solver" ? (
            <AiChat
              onEscalate={(q) => {
                setEscalated(q);
                setTab("Ask the tutor");
              }}
            />
          ) : (
            <TutorDoubts prefill={escalated} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ═════════ AI tab ═════════ */
type Msg = { id: number; role: "me" | "ai"; text: string; code?: string; source?: string; image?: string; vote?: "up" | "down"; refused?: boolean };

const OFF_TOPIC = /\b(movie|cricket|ipl|politic|election|weather|joke|song|girlfriend|boyfriend|bitcoin|crypto|write my|do my homework|essay)\b/i;
function answerFor(q: string, courseId: string): Omit<Msg, "id" | "role"> {
  const s = q.toLowerCase();
  if (OFF_TOPIC.test(s)) return { text: "I can only help with your course topics, like DSA, aptitude, system design and interviews. Try asking about something from your classes.", refused: true };
  if (/lca|ancestor/.test(s))
    return {
      text: "The lowest common ancestor is the deepest node that has both p and q below it. Walk down from the root. If both nodes are on the left, go left; if both are on the right, go right. The first node where they split is the answer. In a plain binary tree, recurse into both sides and return the node where both sides found something.",
      code: "TreeNode* lca(TreeNode* root, TreeNode* p, TreeNode* q) {\n  if (!root || root == p || root == q) return root;\n  auto l = lca(root->left, p, q);\n  auto r = lca(root->right, p, q);\n  return l && r ? root : (l ? l : r);\n}",
      source: "LCA notes and dry runs · Class 19",
    };
  if (/window|subarray|substring/.test(s))
    return {
      text: "Use a sliding window when the answer is a contiguous part of the array. Grow the right end, and shrink the left end while the window breaks the rule. Each element enters and leaves once, so it is O(n).",
      code: "int longest(string s) {\n  unordered_map<char,int> seen; int best = 0;\n  for (int l = 0, r = 0; r < s.size(); r++) {\n    if (seen.count(s[r])) l = max(l, seen[s[r]] + 1);\n    seen[s[r]] = r; best = max(best, r - l + 1);\n  }\n  return best;\n}",
      source: "Sliding window · Class 02",
    };
  if (/percent|ratio|work|speed|interest/.test(s))
    return { text: "For successive changes of a% and b%, the net change is a + b + ab/100. So +20% then −20% gives 20 − 20 − 4 = −4%, a 4% fall. Use the same trick for discounts and population growth.", source: "Shortcut formulas · Time & work" };
  if (/cache|load balanc|database|scal/.test(s))
    return { text: "Start from the read/write ratio. Read-heavy systems gain the most from a cache in front of the database. Use write-through when the cache must never be stale, and write-back when write speed matters more and you can accept a small risk of loss.", source: "Numbers every engineer should know" };
  return {
    text: `Here is how I would think about it for ${shortCourse(courseId)}: break the question into the input, the output and the rule that links them. Try a tiny example by hand first, then look for the pattern your tutor showed in class. If you share the exact problem, I can walk through it step by step.`,
    source: "Your course notes",
  };
}

function AiChat({ onEscalate }: { onEscalate: (q: string) => void }) {
  const toast = useToast();
  const [course, setCourse] = useState(ongoingCourses[0].id);
  const [used, setUsed] = useStored("ai-used", 8);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [image, setImage] = useState<string>();
  const [streaming, setStreaming] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const seq = useRef(1);
  const left = AI_DAILY_LIMIT - used;

  useEffect(() => {
    if (msgs.length) end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [msgs]);

  const ask = (e?: FormEvent, preset?: string) => {
    e?.preventDefault();
    const q = (preset ?? draft).trim();
    if (!q || streaming) return;
    if (left <= 0) return toast({ tone: "error", text: "You have used today's questions. They reset at midnight." });
    const a = answerFor(q, course);
    const id = (seq.current += 2);
    setMsgs((m) => [...m, { id, role: "me", text: q, image }, { id: id + 1, role: "ai", text: "", source: a.source, refused: a.refused }]);
    setDraft("");
    setImage(undefined);
    setStreaming(true);
    if (!a.refused) setUsed(used + 1);
    // stream word by word
    const words = a.text.split(" ");
    let k = 0;
    const t = setInterval(() => {
      k += 2;
      setMsgs((m) => m.map((x) => (x.id === id + 1 ? { ...x, text: words.slice(0, k).join(" ") } : x)));
      if (k >= words.length) {
        clearInterval(t);
        setMsgs((m) => m.map((x) => (x.id === id + 1 ? { ...x, code: a.code } : x)));
        setStreaming(false);
      }
    }, 45);
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section className="flex min-h-[60dvh] flex-col overflow-hidden rounded-card border-[1.5px] border-white bg-white/75 backdrop-blur" aria-label="AI chat">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-violet text-white">
            <BrainIcon width={18} height={18} />
          </span>
          <p className="mr-auto font-extrabold">Doubt solver</p>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted">Course</span>
            <select value={course} onChange={(e) => setCourse(e.target.value)} className="min-h-10 rounded-pill border-[1.5px] border-line bg-white px-3 font-semibold outline-none focus:border-brand">
              {ongoingCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {shortCourse(c.id)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5" aria-live="polite">
          {!msgs.length && (
            <div className="grid h-full place-items-center py-8 text-center">
              <div>
                <motion.span animate={{ y: [0, -6, 0] }} transition={{ duration: 3, repeat: Infinity }} className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-violet-soft text-violet-deep">
                  <SparkIcon width={28} height={28} />
                </motion.span>
                <p className="mt-3 text-lg font-extrabold">Stuck on something, {student.name}?</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Ask in plain words. Answers use your course notes, so they match what your tutor taught.</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {["Explain LCA in a binary tree", "When do I use a sliding window?", "Shortcut for successive percentage change"].map((s) => (
                    <button key={s} onClick={() => ask(undefined, s)} className="min-h-11 rounded-pill border-[1.5px] border-line bg-white px-4 text-sm font-semibold hover:border-violet">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <AnimatePresence initial={false}>
            {msgs.map((m) => (
              <motion.div key={m.id} initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={`flex ${m.role === "me" ? "justify-end" : "justify-start"}`}>
                {m.role === "me" ? (
                  <div className="max-w-[85%] rounded-[22px] rounded-br-md bg-ink px-4 py-3 text-white">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                    {m.image && <img src={m.image} alt="Attached screenshot" className="mb-2 max-h-40 rounded-xl" />}
                    <p className="text-[15px]">{m.text}</p>
                  </div>
                ) : (
                  <AiBubble m={m} onVote={(v) => setMsgs((all) => all.map((x) => (x.id === m.id ? { ...x, vote: v } : x)))} onEscalate={() => onEscalate(msgs[msgs.indexOf(m) - 1]?.text ?? "")} />
                )}
              </motion.div>
            ))}
          </AnimatePresence>
          {streaming && msgs.at(-1)?.text === "" && (
            <span className="ml-2 inline-flex gap-1" aria-label="Thinking">
              {[0, 1, 2].map((i) => (
                <motion.span key={i} className="h-2 w-2 rounded-full bg-violet" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.12 }} />
              ))}
            </span>
          )}
          <div ref={end} />
        </div>

        <form onSubmit={ask} className="border-t border-line p-3">
          {image && (
            <div className="mb-2 inline-flex items-center gap-2 rounded-2xl bg-white p-1.5 pr-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={image} alt="Screenshot to send" className="h-12 w-12 rounded-xl object-cover" />
              <button type="button" onClick={() => setImage(undefined)} aria-label="Remove screenshot" className="grid h-8 w-8 place-items-center rounded-full hover:bg-ink/5">
                <CloseIcon width={14} height={14} />
              </button>
            </div>
          )}
          <div className="flex items-end gap-2">
            <label className="grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full bg-ink/5 hover:bg-ink/10" title="Attach a screenshot">
              <UploadIcon width={18} height={18} />
              <span className="sr-only">Attach a screenshot</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  if (f.size > 5 * 1024 * 1024) return toast({ tone: "error", text: "Screenshots up to 5 MB, please" });
                  setImage(URL.createObjectURL(f));
                  e.target.value = "";
                }}
              />
            </label>
            <label className="min-w-0 flex-1">
              <span className="sr-only">Your question</span>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) ask(e as unknown as FormEvent);
                }}
                rows={1}
                maxLength={1500}
                placeholder={left > 0 ? "Ask a doubt…" : "Daily limit reached"}
                disabled={left <= 0}
                className="max-h-40 min-h-12 w-full resize-none rounded-[24px] border-[1.5px] border-line bg-white px-4 py-3 text-[15px] outline-none focus:border-violet focus:shadow-[0_0_0_4px_var(--color-violet-soft)]"
              />
            </label>
            <Button type="submit" variant="dark" disabled={!draft.trim() || streaming || left <= 0} aria-label="Send" className="!h-12 !min-h-12 !w-12 !px-0">
              <ArrowRight width={18} height={18} />
            </Button>
          </div>
          <p className="mt-2 px-1 text-[11px] text-muted">AI can make mistakes. Check important steps with your tutor.</p>
        </form>
      </section>

      <aside className="space-y-4">
        <Panel>
          <p className="text-sm font-bold text-muted">Today&apos;s questions</p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums">
            {left} <span className="text-base font-bold text-muted">of {AI_DAILY_LIMIT} left</span>
          </p>
          <div className="mt-3 flex gap-1" aria-hidden>
            {Array.from({ length: AI_DAILY_LIMIT }, (_, i) => (
              <motion.span key={i} className={`h-2 flex-1 rounded-pill ${i < left ? "bg-violet" : "bg-ink/10"}`} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: i * 0.02 }} />
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Resets at midnight. Off-topic questions do not count.</p>
        </Panel>
        <Panel>
          <p className="font-extrabold">Need a human?</p>
          <p className="mt-1 text-sm text-muted">Send any doubt to your tutor. They usually reply within a day.</p>
          <Button variant="ghost" className="mt-3 w-full" onClick={() => onEscalate(msgs.filter((m) => m.role === "me").at(-1)?.text ?? "")}>
            Ask the tutor
          </Button>
        </Panel>
      </aside>
    </div>
  );
}

function AiBubble({ m, onVote, onEscalate }: { m: Msg; onVote: (v: "up" | "down") => void; onEscalate: () => void }) {
  const toast = useToast();
  return (
    <div className="max-w-[92%] sm:max-w-[85%]">
      <div className={`rounded-[22px] rounded-bl-md px-4 py-3 ${m.refused ? "bg-butter/50" : "bg-white"}`}>
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{m.text}</p>
        {m.code && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="relative mt-3 overflow-hidden rounded-2xl bg-ink">
            <button
              onClick={() => {
                void navigator.clipboard?.writeText(m.code!);
                toast({ tone: "success", text: "Code copied" });
              }}
              className="absolute right-2 top-2 min-h-9 rounded-pill bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20"
            >
              Copy
            </button>
            <pre className="overflow-x-auto p-4 pr-16 text-[13px] leading-relaxed text-white/90">
              <code>{m.code}</code>
            </pre>
          </motion.div>
        )}
      </div>
      {m.text && !m.refused && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1 pl-1 text-xs">
          {m.source && <Chip tone="violet">From: {m.source}</Chip>}
          <button onClick={() => onVote("up")} aria-pressed={m.vote === "up"} aria-label="Helpful" className={`grid h-9 w-9 place-items-center rounded-full ${m.vote === "up" ? "bg-mint" : "hover:bg-white"}`}>
            👍
          </button>
          <button onClick={() => onVote("down")} aria-pressed={m.vote === "down"} aria-label="Not helpful" className={`grid h-9 w-9 place-items-center rounded-full ${m.vote === "down" ? "bg-blush" : "hover:bg-white"}`}>
            👎
          </button>
          <button onClick={onEscalate} className="min-h-9 rounded-pill px-3 font-bold text-brand-deep hover:bg-brand-soft">
            Escalate to tutor
          </button>
        </div>
      )}
    </div>
  );
}

/* ═════════ Tutor tab ═════════ */
const STATUS_TONE = { open: "brand", answered: "violet", resolved: "mint" } as const;
const FILTERS = ["All", "Open", "Answered", "Resolved"] as const;

function TutorDoubts({ prefill }: { prefill: string }) {
  const toast = useToast();
  const [mine, setMine] = useStored<Thread[]>("my-threads", []);
  const [resolved, setResolved] = useStored<string[]>("resolved-threads", []);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState({ course: ongoingCourses[0].id, topic: "", text: prefill });
  const [files, setFiles] = useState<UpFile[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [reply, setReply] = useState("");

  const all = [...mine, ...seedThreads].map((t) => (resolved.includes(t.id) ? { ...t, status: "resolved" as const } : t));
  const list = all.filter((t) => filter === "All" || t.status === filter.toLowerCase());
  const open = all.find((t) => t.id === openId);

  const post = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.topic.trim().length < 2) errs.topic = "Add a short topic, like “Trees”";
    if (form.text.trim().length < 10) errs.text = "Describe the doubt in a sentence or two";
    if (!uploadsDone(files)) errs.files = "Wait for uploads to finish";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const t: Thread = { id: `my-${Date.now()}`, courseId: form.course, topic: form.topic.trim(), question: form.text.trim(), status: "open", askedAgo: "Just now", replies: [] };
    setMine([t, ...mine]);
    setForm({ ...form, topic: "", text: "" });
    setFiles([]);
    toast({ tone: "success", text: "Sent to your tutor. You will get a notification when they reply." });
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0">
        <PillTabs tabs={FILTERS} value={filter} onChange={setFilter} label="Doubt status" />
        {list.length ? (
          <ul className="mt-4 space-y-3">
            <AnimatePresence initial={false}>
              {list.map((t) => (
                <motion.li key={t.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <button onClick={() => setOpenId(openId === t.id ? null : t.id)} aria-expanded={openId === t.id} className="w-full rounded-card border-[1.5px] border-white bg-white/80 p-4 text-left backdrop-blur transition-shadow hover:shadow-soft sm:p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip tone={STATUS_TONE[t.status]}>{t.status[0].toUpperCase() + t.status.slice(1)}</Chip>
                      <CourseTag id={t.courseId} tone={courseTone(t.courseId)} />
                      <span className="text-xs text-muted">· {t.topic} · {t.askedAgo}</span>
                    </div>
                    <p className="mt-2 font-bold">{t.question}</p>
                    <p className="mt-1 text-xs text-muted">{t.replies.length ? `${t.replies.length} repl${t.replies.length > 1 ? "ies" : "y"}` : "Waiting for a reply"}</p>
                  </button>
                  <AnimatePresence>
                    {open?.id === t.id && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        <div className="mx-3 -mt-3 rounded-b-card bg-white/60 p-4 pt-6">
                          <ul className="space-y-3">
                            {t.replies.map((r, k) => (
                              <li key={k} className={`flex gap-2 ${r.from === "you" ? "justify-end" : ""}`}>
                                {r.from === "tutor" && <Avatar seed={k} size={32} ring={false} />}
                                <div className={`max-w-[85%] rounded-[18px] px-3.5 py-2.5 text-sm ${r.from === "you" ? "bg-ink text-white" : "bg-white"}`}>
                                  <p className="text-[11px] font-bold opacity-60">
                                    {r.name} · {r.ago}
                                  </p>
                                  <p className="mt-0.5">{r.text}</p>
                                </div>
                              </li>
                            ))}
                          </ul>
                          {t.status !== "resolved" && (
                            <form
                              className="mt-3 flex gap-2"
                              onSubmit={(e) => {
                                e.preventDefault();
                                if (!reply.trim()) return;
                                const upd = { ...t, replies: [...t.replies, { from: "you" as const, name: "You", text: reply.trim(), ago: "Just now" }] };
                                setMine(mine.some((x) => x.id === t.id) ? mine.map((x) => (x.id === t.id ? upd : x)) : [upd, ...mine]);
                                setReply("");
                              }}
                            >
                              <label className="min-w-0 flex-1">
                                <span className="sr-only">Reply</span>
                                <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply" className="h-11 w-full rounded-pill border-[1.5px] border-line bg-white px-4 outline-none focus:border-brand" />
                              </label>
                              <Button type="submit" variant="dark" className="!min-h-11">
                                Send
                              </Button>
                            </form>
                          )}
                          {t.status === "answered" && (
                            <button onClick={() => setResolved([...resolved, t.id])} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-pill bg-mint px-4 text-sm font-bold">
                              <CheckIcon width={15} height={15} strokeWidth={3} /> Mark resolved
                            </button>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <div className="mt-4">
            <EmptyState title="No doubts here" body="Questions you send to your tutors show up here with their replies." />
          </div>
        )}
      </div>

      <Panel aria-labelledby="ask" className="lg:sticky lg:top-6 lg:self-start">
        <h2 id="ask" className="flex items-center gap-2 text-lg font-extrabold">
          <ChatIcon width={20} height={20} /> Ask your tutor
        </h2>
        <form onSubmit={post} noValidate className="mt-4 space-y-4">
          <SelectField
            label="Course"
            value={shortCourse(form.course)}
            onChange={(e) => setForm({ ...form, course: ongoingCourses.find((c) => shortCourse(c.id) === e.target.value)?.id ?? form.course })}
            options={ongoingCourses.map((c) => shortCourse(c.id))}
          />
          <Field label="Topic" value={form.topic} error={errors.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="e.g. Trees" />
          <TextArea label="Your question" rows={4} value={form.text} error={errors.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="What did you try, and where did you get stuck?" />
          <Uploader label="Attachments" accept={["png", "jpg", "pdf"]} maxMb={5} max={3} value={files} onChange={setFiles} />
          {errors.files && <p className="text-[13px] text-danger">{errors.files}</p>}
          <Button type="submit" className="w-full">
            Send to tutor
          </Button>
        </form>
      </Panel>
    </div>
  );
}
