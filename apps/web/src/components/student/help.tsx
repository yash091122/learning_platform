"use client";

/* S-23 Support tickets and S-24 Refer and earn. */

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { Art } from "../art";
import { AnimatePresence, motion } from "motion/react";
import { useState, type FormEvent, type MouseEvent } from "react";
import { CONTACT, rupees } from "@/lib/site";
import { student } from "@/lib/data";
import {
  referral,
  TICKET_CATEGORIES,
  tickets,
  type Ticket,
} from "@/lib/student";
import { useStored } from "@/lib/use-now";
import { fieldErrors, ticketSchema } from "@/lib/validation";
import {
  ArrowRight,
  ChatIcon,
  ChevronDown,
  PlusIcon,
  ShareIcon,
  WhatsAppIcon,
} from "../icons";
import {
  Button,
  Dialog,
  EmptyState,
  Field,
  SelectField,
  TextArea,
  useToast,
} from "../kit";
import { burstConfetti, Counter } from "../motion";
import { ShareSheet } from "../share";
import { Avatar } from "../ui";
import { Chip, Panel, PillTabs, type ChipTone } from "./kit";

/* ═════════ S-23 Support ═════════ */
const T_CHIP: Record<Ticket["status"], [ChipTone, string]> = {
  open: ["brand", "Open"],
  waiting: ["violet", "Reply from us"],
  closed: ["muted", "Closed"],
};
const T_TABS = ["Open", "Closed"] as const;

export function Support() {
  const toast = useToast();
  const [mine, setMine] = useStored<Ticket[]>("my-tickets", []);
  const [replies, setReplies] = useStored<Record<string, Ticket["messages"]>>(
    "ticket-replies",
    {},
  );
  const [closed, setClosed] = useStored<string[]>("closed-tickets", []);
  const [tab, setTab] = useState<(typeof T_TABS)[number]>("Open");
  const [open, setOpen] = useState<string | null>(null);
  const [form, setForm] = useState(false);

  const all = [...mine, ...tickets].map((t) => ({
    ...t,
    status: closed.includes(t.id) ? ("closed" as const) : t.status,
    messages: [...t.messages, ...(replies[t.id] ?? [])],
  }));
  const shown = all.filter((t) =>
    tab === "Open" ? t.status !== "closed" : t.status === "closed",
  );

  return (
    <>
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link
          href="/help"
          className="flex min-h-16 items-center gap-3 rounded-3xl bg-white/75 p-4 font-bold transition-transform hover:-translate-y-0.5"
        >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-violet-soft text-violet-deep">
            ?
          </span>{" "}
          Read the FAQ
        </Link>
        <a
          href={CONTACT.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-16 items-center gap-3 rounded-3xl bg-white/75 p-4 font-bold transition-transform hover:-translate-y-0.5"
        >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-mint/50">
            <WhatsAppIcon width={18} height={18} />
          </span>
          Chat on WhatsApp
        </a>
        <button
          onClick={() => setForm(true)}
          className="flex min-h-16 items-center gap-3 rounded-3xl bg-brand p-4 text-left font-bold text-ink transition-transform hover:-translate-y-0.5"
        >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-white/60">
            <PlusIcon width={18} height={18} />
          </span>
          New ticket
        </button>
      </div>

      <PillTabs
        tabs={T_TABS}
        value={tab}
        onChange={setTab}
        label="Ticket status"
        counts={{
          Open: all.filter((t) => t.status !== "closed").length,
          Closed: all.filter((t) => t.status === "closed").length,
        }}
        className="mb-4"
      />

      {shown.length ? (
        <motion.ul layout className="space-y-3">
          {shown.map((t) => {
            const [tone, label] = T_CHIP[t.status];
            const isOpen = open === t.id;
            return (
              <motion.li key={t.id} layout>
                <Panel as="article" className="!p-0">
                  <button
                    onClick={() => setOpen(isOpen ? null : t.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-start gap-3 p-4 text-left sm:p-5"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">
                      <ChatIcon width={18} height={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-bold">{t.subject}</span>
                        <Chip tone={tone}>{label}</Chip>
                      </span>
                      <span className="mt-0.5 block text-sm text-muted">
                        {t.id} · {t.category} · {t.ago}
                      </span>
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      className="mt-2"
                    >
                      <ChevronDown width={18} height={18} />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <TicketThread
                          t={t}
                          onReply={(text) =>
                            setReplies({
                              ...replies,
                              [t.id]: [
                                ...(replies[t.id] ?? []),
                                { from: "you", text, ago: "Just now" },
                              ],
                            })
                          }
                          onClose={() => {
                            setClosed([...closed, t.id]);
                            setOpen(null);
                            toast({
                              tone: "success",
                              text: "Ticket closed. Glad it is sorted!",
                              action: {
                                label: "Undo",
                                run: () => setClosed(closed),
                              },
                            });
                          }}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Panel>
              </motion.li>
            );
          })}
        </motion.ul>
      ) : (
        <EmptyState
          title={tab === "Open" ? "No open tickets" : "No closed tickets"}
          body="Stuck on something? Raise a ticket and we reply within 24 hours."
          action={<Button onClick={() => setForm(true)}>New ticket</Button>}
        />
      )}

      <TicketForm
        open={form}
        onClose={() => setForm(false)}
        onCreate={(t) => {
          setMine([t, ...mine]);
          setTab("Open");
          setOpen(t.id);
          setForm(false);
        }}
      />
    </>
  );
}

function TicketThread({
  t,
  onReply,
  onClose,
}: {
  t: Ticket;
  onReply: (text: string) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  return (
    <div className="border-t border-line px-4 pb-4 pt-3 sm:px-5">
      <ul className="space-y-2">
        {t.messages.map((m, i) => (
          <motion.li
            key={i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.from === "you" ? "ml-auto bg-ink text-white" : "bg-violet-soft"}`}
          >
            <span
              className={`block text-[11px] font-bold ${m.from === "you" ? "text-white/60" : "text-violet-deep"}`}
            >
              {m.from === "you" ? "You" : "Support team"} · {m.ago}
            </span>
            {m.text}
          </motion.li>
        ))}
      </ul>
      {t.status !== "closed" && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim()) return;
              onReply(text.trim());
              setText("");
            }}
            className="mt-3 flex gap-2"
          >
            <label className="min-w-0 flex-1">
              <span className="sr-only">Reply</span>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write a reply"
                maxLength={1000}
                className="h-11 w-full rounded-pill border-[1.5px] border-line bg-white px-4 text-sm outline-none focus:border-brand"
              />
            </label>
            <button
              type="submit"
              disabled={!text.trim()}
              aria-label="Send reply"
              className="grid h-11 w-11 place-items-center rounded-full bg-ink text-white disabled:opacity-40"
            ><Liquid />
              <ArrowRight width={17} height={17} />
            </button>
          </form>
          <button
            onClick={onClose}
            className="mt-2 min-h-11 rounded-pill px-3 text-sm font-bold text-muted hover:text-ink"
          >
            My issue is solved, close ticket
          </button>
        </>
      )}
    </div>
  );
}

function TicketForm({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (t: Ticket) => void;
}) {
  const [v, setV] = useState({ category: "", subject: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => {
    setV({ ...v, [k]: e.target.value });
    setErrors((x) => ({ ...x, [k]: "" }));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = ticketSchema.safeParse(v);
    if (!r.success) return setErrors(fieldErrors(r.error));
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      const id = `TCK-${2100 + Math.floor(Math.random() * 800)}`;
      onCreate({
        id,
        ...r.data,
        status: "open",
        ago: "Just now",
        messages: [{ from: "you", text: r.data.message, ago: "Just now" }],
      });
      setV({ category: "", subject: "", message: "" });
    }, 700);
  };
  return (
    <Dialog open={open} onClose={onClose} title="New ticket">
      <form onSubmit={submit} noValidate className="space-y-4">
        <SelectField
          label="Category"
          required
          options={["Choose one", ...TICKET_CATEGORIES]}
          value={v.category}
          onChange={set("category")}
          error={errors.category}
        />
        <Field
          label="Subject"
          autoFocus
          value={v.subject}
          onChange={set("subject")}
          error={errors.subject}
          maxLength={120}
        />
        <TextArea
          label="What happened?"
          rows={4}
          value={v.message}
          onChange={set("message")}
          error={errors.message}
          hint="Add the class, time or payment ID if it helps"
          maxLength={2000}
        />
        <p className="text-xs text-muted">
          We reply within 24 hours, by email and here.
        </p>
        <Button type="submit" loading={busy} className="w-full">
          Send ticket
        </Button>
      </form>
    </Dialog>
  );
}

/* ═════════ S-24 Refer and earn ═════════ */
const REWARD = 50000;
export function Refer() {
  const toast = useToast();
  const earned = referral.friends.reduce((s, f) => s + f.reward, 0);
  const copy = async (e: MouseEvent) => {
    try {
      await navigator.clipboard.writeText(referral.code);
      burstConfetti(e.clientX, e.clientY, 16);
      toast({ tone: "success", text: "Code copied" });
    } catch {
      toast({
        tone: "error",
        text: "Could not copy. Select the code to copy it.",
      });
    }
  };
  const [sharing, setSharing] = useState(false);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative isolate overflow-hidden rounded-card border-[1.5px] border-brand-deep bg-brand p-6 sm:p-8 lg:col-span-7"
      >
        <motion.span
          aria-hidden
          className="absolute -right-3 -top-3 -z-10"
          animate={{ rotate: [0, 12, 0], y: [0, -6, 0] }}
          transition={{ duration: 4, repeat: Infinity }}
        >
          <Art name="🎁" className="w-20 sm:w-32" />
        </motion.span>
        <h2 className="max-w-sm pr-12 sm:pr-0 text-[clamp(1.5rem,1.2rem+1.2vw,2.25rem)] font-extrabold leading-tight tracking-tight">
          Give {rupees(REWARD)}, get {rupees(REWARD)}
        </h2>
        <p className="mt-2 max-w-md text-ink/75">
          Your friend saves {rupees(REWARD)} on their first course. You get{" "}
          {rupees(REWARD)} credit once they finish their first week.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            onClick={copy}
            className="ticket flex min-h-14 items-center gap-3 rounded-2xl bg-white px-6 font-mono text-xl font-extrabold tracking-widest"
            aria-label={`Copy code ${referral.code}`}
          >
            {referral.code}
            <span className="font-sans text-xs font-bold tracking-normal text-muted">
              Copy
            </span>
          </button>
          <Button variant="dark" onClick={() => setSharing(true)}>
            <ShareIcon width={16} height={16} /> Share
          </Button>
        </div>
        <ShareSheet
          open={sharing}
          onClose={() => setSharing(false)}
          path={`/signup?ref=${referral.code}`}
          text={`I am preparing for placements here. Use my code ${referral.code} to get ${rupees(REWARD)} off your first course:`}
          card={{
            eyebrow: `Invite from ${student.name}`,
            title: `${rupees(REWARD)} off your first placement course`,
            sub: `Code ${referral.code}`,
            tone: "peach",
          }}
        />
      </motion.section>

      <section className="grid grid-cols-2 gap-4 lg:col-span-5">
        <Panel className="flex flex-col justify-between">
          <p className="text-sm font-bold text-muted">Credit earned</p>
          <p className="mt-2 text-3xl font-extrabold">
            ₹<Counter value={earned / 100} grouped />
          </p>
        </Panel>
        <Panel className="flex flex-col justify-between">
          <p className="text-sm font-bold text-muted">Friends joined</p>
          <p className="mt-2 text-3xl font-extrabold">
            <Counter value={referral.friends.length} />
          </p>
        </Panel>
        <Panel className="col-span-2 !p-4">
          <ol className="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
            {["Share your code", "Friend enrolls", "You both save"].map(
              (s, i) => (
                <li key={s}>
                  <span className="mx-auto mb-1 grid h-8 w-8 place-items-center rounded-full bg-ink font-extrabold text-white">
                    {i + 1}
                  </span>
                  {s}
                </li>
              ),
            )}
          </ol>
        </Panel>
      </section>

      <Panel className="lg:col-span-12" aria-labelledby="friends">
        <h2 id="friends" className="text-lg font-extrabold">
          Your friends
        </h2>
        <ul className="mt-3 divide-y divide-line">
          {referral.friends.map((f) => (
            <li key={f.name} className="flex items-center gap-3 py-3">
              <Avatar seed={f.seed} size={40} ring={false} />
              <span className="min-w-0 flex-1 font-bold">{f.name}</span>
              <Chip tone={f.reward ? "mint" : "muted"}>{f.status}</Chip>
              <span className="w-16 text-right font-extrabold tabular-nums">
                {f.reward ? `+${rupees(f.reward)}` : "—"}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">
          Credit is used automatically at checkout. It cannot be withdrawn as
          cash.
        </p>
      </Panel>
    </div>
  );
}
