"use client";

/* T-13 Doubts queue: filter by batch and status, reply with text and an image, resolve, save as FAQ. */

import { Liquid } from "../liquid-glass";
import { AnimatePresence, motion } from "motion/react";
import { useState, type ChangeEvent } from "react";
import { getTBatch, getTStudent, REPLY_TARGET_HOURS, type TDoubt } from "@/lib/tutor";
import { useStored } from "@/lib/use-now";
import { CheckIcon, ClockIcon, CloseIcon, FileIcon } from "../icons";
import { Button, Dialog, EmptyState, Field, SelectField, TextArea, useToast } from "../kit";
import { Avatar } from "../ui";
import { Chip, PageHead, Panel, PillTabs } from "../student/kit";
import { useDoubts } from "./kit";
import { Glass } from "../glass";

type Faq = { id: string; batchId: string; q: string; a: string };
const TABS = ["Unanswered", "Answered", "Resolved", "All"] as const;
const ago = (h: number) => (h < 1 ? "just now" : h < 24 ? `${h}h ago` : `${Math.floor(h / 24)}d ago`);
const MAX_IMG = 1024 * 1024;

export function TutorDoubts() {
  const { list, unanswered, save } = useDoubts();
  const [faqs, setFaqs] = useStored<Faq[]>("tutor-faqs", []);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Unanswered");
  const [batch, setBatch] = useState("All batches");
  const [openId, setOpenId] = useState<string | null>(null);
  const overdue = unanswered.filter((d) => d.hoursAgo >= REPLY_TARGET_HOURS);
  const batchIds = [...new Set(list.map((d) => d.batchId))];
  const shown = list
    .filter((d) => tab === "All" || d.status === tab.toLowerCase())
    .filter((d) => batch === "All batches" || getTBatch(d.batchId)?.name === batch)
    .sort((a, b) => b.hoursAgo - a.hoursAgo);
  const open = list.find((d) => d.id === openId);

  return (
    <>
      <PageHead title="Doubts" note={`${unanswered.length} waiting · reply within ${REPLY_TARGET_HOURS} hours`} />
      <AnimatePresence>
        {overdue.length > 0 && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} role="status" className="mb-4 flex items-center gap-3 rounded-card bg-blush/40 p-4 text-sm">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-danger text-white">
              <ClockIcon width={18} height={18} />
            </span>
            <span>
              <b>
                {overdue.length} {overdue.length === 1 ? "doubt is" : "doubts are"} past {REPLY_TARGET_HOURS} hours.
              </b>{" "}
              Students see the reply time on your profile.
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PillTabs tabs={TABS} value={tab} onChange={setTab} label="Doubt status" />
        <SelectField label="Batch" className="sm:w-64" options={["All batches", ...batchIds.map((id) => getTBatch(id)!.name)]} value={batch} onChange={(e) => setBatch(e.target.value)} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
        <div className={open ? "hidden lg:block" : ""}>
          {shown.length ? (
            <ul className="space-y-2.5">
              <AnimatePresence initial={false}>
                {shown.map((d) => (
                  <motion.li key={d.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }}>
                    <DoubtRow d={d} active={d.id === openId} onOpen={() => setOpenId(d.id)} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          ) : (
            <EmptyState title={tab === "Unanswered" ? "All caught up" : "Nothing here"} body={tab === "Unanswered" ? "No doubts are waiting for you. Nice work." : "Try another filter."} />
          )}
          {faqs.length > 0 && (
            <Panel className="mt-4" aria-labelledby="faq-h">
              <h2 id="faq-h" className="font-extrabold">
                Saved FAQs ({faqs.length})
              </h2>
              <ul className="mt-2 space-y-2 text-sm">
                {faqs.map((f) => (
                  <li key={f.id} className="flex items-start gap-2 rounded-2xl bg-white p-3">
                    <span className="min-w-0 flex-1">
                      <b className="block">{f.q}</b>
                      <span className="text-muted">{getTBatch(f.batchId)?.name}</span>
                    </span>
                    <button onClick={() => setFaqs(faqs.filter((x) => x.id !== f.id))} aria-label={`Remove FAQ: ${f.q}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted hover:text-danger">
                      <CloseIcon width={14} height={14} />
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        {open ? (
          <Thread
            key={open.id}
            d={open}
            onBack={() => setOpenId(null)}
            onSave={(v) => save(open.id, v)}
            onFaq={(q, a) => setFaqs([{ id: `faq${faqs.length + 1}-${open.id}`, batchId: open.batchId, q, a }, ...faqs])}
            hasFaq={faqs.some((f) => f.id.endsWith(open.id))}
          />
        ) : (
          <div className="hidden min-h-80 place-items-center rounded-card border-[1.5px] border-dashed border-line text-sm text-muted lg:grid">Pick a doubt to reply</div>
        )}
      </div>
    </>
  );
}

function DoubtRow({ d, active, onOpen }: { d: TDoubt; active: boolean; onOpen: () => void }) {
  const st = getTStudent(d.studentId);
  const late = d.status === "unanswered" && d.hoursAgo >= REPLY_TARGET_HOURS;
  return (
    <button onClick={onOpen} aria-current={active} className={`wob relative flex w-full items-start gap-3 rounded-[24px] p-4 text-left ${active ? "[--rim:var(--color-ink)]" : ""}`}>
      <Glass most={24} />
      <Avatar seed={st?.seed ?? 0} size={40} ring={false} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
          <b className="text-ink">{st?.name}</b> · {getTBatch(d.batchId)?.name}
        </span>
        <span className="mt-1 line-clamp-2 text-sm font-semibold">{d.question}</span>
        <span className="mt-2 flex flex-wrap items-center gap-1.5">
          <Chip>{d.topic}</Chip>
          {d.status === "unanswered" ? <Chip tone={late ? "danger" : "brand"}>{ago(d.hoursAgo)}</Chip> : <Chip tone={d.status === "resolved" ? "mint" : "violet"}>{d.status === "resolved" ? "Resolved" : "Answered"}</Chip>}
        </span>
      </span>
    </button>
  );
}

function Thread({ d, onBack, onSave, onFaq, hasFaq }: { d: TDoubt; onBack: () => void; onSave: (v: { status: TDoubt["status"]; replies: TDoubt["replies"] }) => void; onFaq: (q: string, a: string) => void; hasFaq: boolean }) {
  const toast = useToast();
  const st = getTStudent(d.studentId);
  const [text, setText] = useState("");
  const [image, setImage] = useState<string>();
  const [error, setError] = useState("");
  const [faq, setFaq] = useState(false);
  const lastAnswer = [...d.replies].reverse().find((r) => r.from === "tutor")?.text ?? "";
  const [faqQ, setFaqQ] = useState(d.question);
  const [faqA, setFaqA] = useState(lastAnswer);

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) return setError("Pick an image (PNG or JPG)");
    if (f.size > MAX_IMG) return setError("Keep the image under 1 MB");
    const r = new FileReader();
    r.onload = () => (setImage(String(r.result)), setError(""));
    r.readAsDataURL(f);
  };
  const send = () => {
    if (text.trim().length < 2 && !image) return setError("Write a reply or add an image");
    onSave({ status: d.status === "resolved" ? "resolved" : "answered", replies: [...d.replies, { from: "tutor", text: text.trim(), ago: "just now", image }] });
    setText("");
    setImage(undefined);
    toast({ tone: "success", text: `Reply sent to ${st?.name.split(" ")[0]}` });
  };

  return (
    <Panel className="min-w-0" aria-label="Doubt thread">
      <button onClick={onBack} className="mb-3 min-h-11 text-sm font-bold text-muted lg:hidden">
        ← All doubts
      </button>
      <div className="flex items-center gap-3">
        <Avatar seed={st?.seed ?? 0} size={44} ring={false} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-extrabold">{st?.name}</p>
          <p className="truncate text-sm text-muted">
            {getTBatch(d.batchId)?.name} · {d.topic} · asked {ago(d.hoursAgo)}
          </p>
        </div>
      </div>
      <p className="mt-4 rounded-[24px] rounded-tl-md bg-app p-4 font-semibold">{d.question}</p>
      <ul className="mt-3 space-y-2.5">
        <AnimatePresence initial={false}>
          {d.replies.map((r, i) => (
            <motion.li key={i} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={`max-w-[90%] rounded-[24px] p-4 text-sm ${r.from === "tutor" ? "ml-auto rounded-tr-md bg-violet-soft" : "rounded-tl-md bg-app"}`}>
              {r.text && <p>{r.text}</p>}
              {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
              {r.image && <img src={r.image} alt="Attached by you" className="mt-2 max-h-60 rounded-2xl" />}
              <p className="mt-1 text-xs text-muted">{r.from === "tutor" ? "You" : st?.name.split(" ")[0]} · {r.ago}</p>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {d.status !== "resolved" && (
        <div className="mt-4 space-y-2">
          <TextArea label="Your reply" rows={3} value={text} onChange={(e) => (setText(e.target.value), setError(""))} error={error} />
          {image && (
            <div className="relative inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
              <img src={image} alt="Image to attach" className="max-h-32 rounded-2xl" />
              <button onClick={() => setImage(undefined)} aria-label="Remove image" className="absolute -right-2 -top-2 grid h-8 w-8 place-items-center rounded-full bg-ink text-white">
                <CloseIcon width={12} height={12} />
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-pill bg-white px-4 text-sm font-bold focus-within:ring-4 focus-within:ring-brand-soft"><Liquid clear />
              <FileIcon width={15} height={15} /> Add image
              <input type="file" accept="image/*" className="sr-only" onChange={pick} />
            </label>
            <Button className="flex-1 sm:flex-none" onClick={send}>
              Send reply
            </Button>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
        {d.status === "resolved" ? (
          <Button variant="ghost" onClick={() => onSave({ status: d.replies.some((r) => r.from === "tutor") ? "answered" : "unanswered", replies: d.replies })}>
            Reopen
          </Button>
        ) : (
          <Button variant="ghost" disabled={!d.replies.some((r) => r.from === "tutor")} onClick={() => (onSave({ status: "resolved", replies: d.replies }), toast({ tone: "success", text: "Marked resolved" }))}>
            <CheckIcon width={15} height={15} /> Mark resolved
          </Button>
        )}
        <Button variant="ghost" disabled={!lastAnswer || hasFaq} onClick={() => (setFaqA(lastAnswer), setFaq(true))}>
          {hasFaq ? "Saved as FAQ" : "Save as FAQ"}
        </Button>
      </div>

      <Dialog open={faq} onClose={() => setFaq(false)} title="Save as FAQ">
        <p className="mb-3 text-sm text-muted">Students in {getTBatch(d.batchId)?.name} see this in the course FAQs. The student&apos;s name is not shown.</p>
        <Field label="Question" value={faqQ} onChange={(e) => setFaqQ(e.target.value)} />
        <TextArea label="Answer" rows={4} className="mt-3" value={faqA} onChange={(e) => setFaqA(e.target.value)} />
        <Button
          className="mt-4 w-full"
          disabled={faqQ.trim().length < 5 || faqA.trim().length < 5}
          onClick={() => {
            onFaq(faqQ.trim(), faqA.trim());
            setFaq(false);
            toast({ tone: "success", text: "Added to FAQs" });
          }}
        >
          Save FAQ
        </Button>
      </Dialog>
    </Panel>
  );
}
