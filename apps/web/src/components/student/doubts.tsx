"use client";

/* S-15 Doubts: the AI (./doubt-ai) and the tutor. */

import { Liquid } from "../liquid-glass";
import { AnimatePresence, motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { ongoingCourses } from "@/lib/data";
import { courseTone, shortCourse, threads as seedThreads, type Thread } from "@/lib/student";
import { useStored } from "@/lib/use-now";
import { ChatIcon, CheckIcon } from "../icons";
import { Button, EmptyState, Field, SelectField, TextArea, useToast } from "../kit";
import { Avatar } from "../ui";
import { Chip, CourseTag, PageHead, Panel, PillTabs } from "./kit";
import { Uploader, uploadsDone, type UpFile } from "./uploader";
import { Glass } from "../glass";
import { DoubtAi } from "./doubt-ai";

const TABS = ["Ask AI", "Ask the tutor"] as const;

export function Doubts() {
  /** What the AI could not settle; null while the AI is open. */
  const [forTutor, setForTutor] = useState<string | null>(null);
  if (forTutor === null) return <DoubtAi onTutor={setForTutor} />;
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <PageHead title="Doubts" note="Your tutors usually reply within a day" />
      <PillTabs tabs={TABS} value="Ask the tutor" onChange={(t) => t === "Ask AI" && setForTutor(null)} label="Who to ask" />
      <div className="mt-5">
        <TutorDoubts prefill={forTutor} />
      </div>
    </motion.div>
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
                  <button onClick={() => setOpenId(openId === t.id ? null : t.id)} aria-expanded={openId === t.id} className="wob relative w-full rounded-card p-4 text-left sm:p-5">
                    <Glass most={32} />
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
                            <button onClick={() => setResolved([...resolved, t.id])} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-pill bg-mint px-4 text-sm font-bold"><Liquid />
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
