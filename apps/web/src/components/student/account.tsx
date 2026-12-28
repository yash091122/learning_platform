"use client";

/* S-18 Certificates, S-19 Payments, S-20 Refund sheet, S-21 Notifications. */

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState, type MouseEvent } from "react";
import { download, invoiceHtml } from "@/lib/checkout";
import { student } from "@/lib/data";
import { BRAND, LOGO_SVG, rupees, shortDate } from "@/lib/site";
import {
  CATALOG_SLUG,
  certificates,
  courseById,
  payments,
  REFUND_REASONS,
  REFUND_WINDOW_DAYS,
  shortCourse,
  type Cert,
  type Notice,
  type Payment,
} from "@/lib/student";
import { useNow, useStored } from "@/lib/use-now";
import {
  AwardIcon,
  CheckIcon,
  ExternalIcon,
  FileIcon,
  LockIcon,
  ShareIcon,
  StarIcon,
} from "../icons";
import {
  Button,
  ButtonLink,
  Dialog,
  EmptyState,
  SelectField,
  TextArea,
  useToast,
} from "../kit";
import { burstConfetti } from "../motion";
import { ShareSheet } from "../share";
import { NoticeRow, useNotifications } from "./header-tools";
import { ReviewDialog, useReviews } from "./review";
import {
  Bar,
  Chip,
  itemVariants,
  listVariants,
  Panel,
  PillTabs,
  type ChipTone,
} from "./kit";
import { Glass } from "../glass";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/* ═════════ S-18 Certificates ═════════ */
export function Certificates() {
  const earned = certificates.filter((c) => c.earned);
  const locked = certificates.filter((c) => !c.earned);
  return (
    <div className="space-y-8">
      <section aria-labelledby="earned">
        <h2 id="earned" className="mb-3 text-lg font-extrabold">
          Earned <span className="text-muted">· {earned.length}</span>
        </h2>
        {earned.length ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {earned.map((c) => c.earned && <EarnedCard key={c.id} c={c} />)}
          </div>
        ) : (
          <EmptyState
            title="No certificates yet"
            body="Finish a course with enough attendance and assignments to earn one."
            action={
              <ButtonLink href="/dashboard/courses">My courses</ButtonLink>
            }
          />
        )}
      </section>
      <section aria-labelledby="locked">
        <h2 id="locked" className="mb-3 text-lg font-extrabold">
          In progress <span className="text-muted">· {locked.length}</span>
        </h2>
        <motion.ul
          variants={listVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {locked.map((c) => !c.earned && <LockedCard key={c.id} c={c} />)}
        </motion.ul>
      </section>
    </div>
  );
}

function EarnedCard({ c }: { c: Extract<Cert, { earned: true }> }) {
  const course = courseById(c.courseId)!;
  const verifyUrl = () => `${window.location.origin}/verify/${c.certId}`;

  const [sharing, setSharing] = useState(false);
  const [rating, setRating] = useState(false);
  const [reviews] = useReviews();
  const pdf = () =>
    download(
      `${c.certId}.html`,
      `<!doctype html><meta charset="utf-8"><title>${c.certId}</title><body style="font-family:system-ui,sans-serif;text-align:center;padding:80px;border:12px double #c2622b;margin:24px">
${LOGO_SVG}<p style="letter-spacing:4px;color:#6b474c">CERTIFICATE OF COMPLETION</p><h1 style="font-size:44px;margin:16px 0">${esc(student.fullName)}</h1>
<p>has completed</p><h2>${esc(course.title)}</h2><p>taught by ${esc(course.tutor)} · ${shortDate(c.issued)}</p>
<p style="color:#6b474c;margin-top:48px">${esc(BRAND)} · ID ${c.certId} · verify at ${esc(verifyUrl())}</p><script>print()</script></body>`,
      "text/html",
    );

  return (
    <motion.article
      initial={{ opacity: 0, y: 20, rotate: -1 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      className="relative isolate overflow-hidden rounded-card border-[1.5px] border-brand-deep bg-brand-soft p-5 sm:p-6"
    >
      <motion.span
        aria-hidden
        className="absolute -right-6 -top-6 -z-10 grid h-32 w-32 place-items-center rounded-full bg-butter text-ink"
        animate={{ rotate: [0, 10, 0] }}
        transition={{ duration: 5, repeat: Infinity }}
      >
        <AwardIcon width={44} height={44} />
      </motion.span>
      <Chip tone="mint">
        <CheckIcon width={11} height={11} strokeWidth={3} /> Earned
      </Chip>
      <h3 className="mt-3 max-w-[75%] text-xl font-extrabold leading-tight">
        {course.title}
      </h3>
      <p className="mt-1 text-sm text-ink/70">
        Issued {shortDate(c.issued)} ·{" "}
        <span className="font-mono select-all">{c.certId}</span>
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button onClick={pdf}>
          <FileIcon width={16} height={16} /> Download PDF
        </Button>
        <Button variant="dark" onClick={() => setSharing(true)}>
          <ShareIcon width={16} height={16} /> Share
        </Button>
      </div>
      {reviews[c.courseId] === undefined && (
        <button
          onClick={() => setRating(true)}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-pill bg-white/70 px-4 text-sm font-bold hover:bg-white"
        ><Liquid clear />
          <StarIcon width={16} height={16} className="text-butter" /> How was
          the course? Rate it
        </button>
      )}
      <ShareSheet
        open={sharing}
        onClose={() => setSharing(false)}
        path={`/verify/${c.certId}`}
        text={`I just completed ${course.title}. Here is my verified certificate:`}
        card={{
          eyebrow: "Verified certificate",
          title: course.title,
          sub: `${student.fullName} · ${c.certId}`,
          tone: "peach",
        }}
      />
      <ReviewDialog
        courseId={c.courseId}
        title={course.title}
        open={rating}
        onClose={() => setRating(false)}
      />
    </motion.article>
  );
}

function LockedCard({ c }: { c: Extract<Cert, { earned: false }> }) {
  return (
    <motion.li variants={itemVariants}>
      <Panel as="article" className="h-full">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-ink/5 text-muted">
            <LockIcon width={18} height={18} />
          </span>
          <h3 className="min-w-0 font-extrabold">{shortCourse(c.courseId)}</h3>
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-muted">
          Still needed
        </p>
        <ul className="mt-2 space-y-3">
          {c.needs.map((n) => {
            const ok = n.done >= n.of;
            return (
              <li key={n.label} className="text-sm">
                <span className="flex justify-between gap-2">
                  <span
                    className={ok ? "text-muted line-through" : "font-semibold"}
                  >
                    {n.label}
                  </span>
                  <span className="font-bold tabular-nums">
                    {n.done}/{n.of}
                  </span>
                </span>
                <Bar
                  value={n.done / n.of}
                  tone={ok ? "mint" : "brand"}
                  className="mt-1.5"
                  label={n.label}
                />
              </li>
            );
          })}
        </ul>
      </Panel>
    </motion.li>
  );
}

/* ═════════ S-19 Payments ═════════ */
type Refund = { reason: string; note: string; at: number };
const PAY_CHIP: Record<Payment["status"], [ChipTone, string]> = {
  paid: ["mint", "Paid"],
  failed: ["danger", "Failed"],
  refunded: ["violet", "Refunded"],
  refund_requested: ["butter", "Refund requested"],
};

export function Payments() {
  const now = useNow(5000);
  const [refunds, setRefunds] = useStored<Record<string, Refund>>(
    "refunds",
    {},
  );
  const [open, setOpen] = useState<Payment | null>(null);
  const [track, setTrack] = useState<string | null>(null);
  const toast = useToast();
  const total = payments
    .filter((p) => p.status === "paid")
    .reduce((s, p) => s + p.amountPaise, 0);

  const invoice = (p: Payment) => {
    const c = courseById(p.courseId)!;
    download(
      `${p.invoice}.html`,
      invoiceHtml({
        no: p.invoice!,
        orderId: p.id,
        name: student.fullName,
        course: c.title,
        amountPaise: p.amountPaise,
        method: p.method,
      }),
      "text/html",
    );
    toast({ tone: "success", text: "Invoice downloaded" });
  };

  return (
    <>
      <section className="relative isolate mb-6 overflow-hidden rounded-card bg-ink p-6 text-white">
        <span
          aria-hidden
          className="absolute -right-10 -top-16 -z-10 h-48 w-48 rounded-full bg-brand/30 blur-3xl"
        />
        <p className="text-sm text-white/65">Total paid</p>
        <p className="mt-1 text-4xl font-extrabold tracking-tight">
          {rupees(total)}
        </p>
        <p className="mt-2 text-sm text-white/65">
          Refunds are possible within {REFUND_WINDOW_DAYS} days of paying, if
          you have attended no more than 2 classes.
        </p>
      </section>

      <motion.ul
        variants={listVariants}
        initial="hidden"
        animate="show"
        className="space-y-3"
      >
        {payments.map((p) => {
          const req = refunds[p.id];
          const status = req ? "refund_requested" : p.status;
          const [tone, label] = PAY_CHIP[status];
          const canRefund =
            p.status === "paid" && !req && p.daysAgo <= REFUND_WINDOW_DAYS;
          return (
            <motion.li key={p.id} variants={itemVariants}>
              <Panel as="article" className="!p-4 sm:!p-5">
                <div className="flex flex-wrap items-start gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">
                      {courseById(p.courseId)?.title}
                    </span>
                    <span className="mt-0.5 block text-sm text-muted">
                      {p.daysAgo === 1 ? "Yesterday" : `${p.daysAgo} days ago`}{" "}
                      · {p.method} ·{" "}
                      <span className="font-mono text-xs">{p.id}</span>
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-lg font-extrabold tabular-nums">
                      {rupees(p.amountPaise)}
                    </span>
                    <Chip tone={tone}>{label}</Chip>
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {p.invoice && p.status !== "failed" && (
                    <button
                      onClick={() => invoice(p)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-pill bg-ink/5 px-4 text-sm font-bold hover:bg-ink/10"
                    ><Liquid clear />
                      <FileIcon width={15} height={15} /> Invoice
                    </button>
                  )}
                  {canRefund && (
                    <button
                      onClick={() => setOpen(p)}
                      className="inline-flex min-h-11 items-center rounded-pill px-4 text-sm font-bold text-danger hover:bg-danger/10"
                    >
                      Request refund
                    </button>
                  )}
                  {req && (
                    <button
                      onClick={() => setTrack(p.id)}
                      className="inline-flex min-h-11 items-center rounded-pill bg-butter/50 px-4 text-sm font-bold"
                    ><Liquid />
                      Track refund
                    </button>
                  )}
                  {p.status === "failed" &&
                    payments.some(
                      (x) => x.courseId === p.courseId && x.status === "paid",
                    ) && (
                      <span className="inline-flex min-h-11 items-center text-sm text-muted">
                        No money was taken. You paid again later.
                      </span>
                    )}
                  {p.status === "failed" &&
                    !payments.some(
                      (x) => x.courseId === p.courseId && x.status === "paid",
                    ) && (
                      <Link
                        href={`/courses/${CATALOG_SLUG[p.courseId]}`}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-pill bg-press px-4 text-sm font-bold text-white"
                      ><Liquid />
                        Retry payment <ExternalIcon width={14} height={14} />
                      </Link>
                    )}
                </div>
              </Panel>
            </motion.li>
          );
        })}
      </motion.ul>

      <RefundSheet
        p={open}
        onClose={() => setOpen(null)}
        onSubmit={(r) => {
          setRefunds({ ...refunds, [open!.id]: r });
          setTrack(open!.id);
          setOpen(null);
        }}
      />
      <Dialog
        open={!!track}
        onClose={() => setTrack(null)}
        title="Refund status"
      >
        {track && refunds[track] && <Tracker r={refunds[track]} now={now} />}
      </Dialog>
    </>
  );
}

/* ═════════ S-20 Refund sheet ═════════ */
function RefundSheet({
  p,
  onClose,
  onSubmit,
}: {
  p: Payment | null;
  onClose: () => void;
  onSubmit: (r: Refund) => void;
}) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const submit = (e: MouseEvent) => {
    if (!reason) return setErr("Pick a reason");
    burstConfetti(e.clientX, e.clientY, 18);
    onSubmit({ reason, note: note.trim(), at: Date.now() });
    setReason("");
    setNote("");
    setErr("");
  };
  const left = p ? REFUND_WINDOW_DAYS - p.daysAgo : 0;
  return (
    <Dialog open={!!p} onClose={onClose} title="Request a refund">
      {p && (
        <>
          <div className="rounded-2xl bg-violet-soft p-4 text-sm">
            <p className="font-bold">Full refund of {rupees(p.amountPaise)}</p>
            <p className="mt-1 text-ink/75">
              You paid {p.daysAgo} days ago, so you are inside the{" "}
              {REFUND_WINDOW_DAYS}-day window ({left}{" "}
              {left === 1 ? "day" : "days"} left). Money goes back to your{" "}
              {p.method} in 5 to 7 working days.
            </p>
          </div>
          <div className="mt-4 space-y-4">
            <SelectField
              label="Reason"
              required
              options={["Choose a reason", ...REFUND_REASONS]}
              value={reason}
              onChange={(e) => (setReason(e.target.value), setErr(""))}
              error={err}
            />
            <TextArea
              label="Anything else? (optional)"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              hint="It helps us improve the course."
            />
          </div>
          <p className="mt-4 text-xs text-muted">
            You lose access to the course, recordings and materials once the
            refund is approved.
          </p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={onClose}>
              Keep the course
            </Button>
            <Button variant="dark" onClick={submit}>
              Request refund
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}

/* Demo timing: approved after 20 s, refunded after 60 s. The API drives real states from the webhook. */
function Tracker({ r, now }: { r: Refund; now: number }) {
  const t = (now || r.at) - r.at;
  const step = t > 60_000 ? 2 : t > 20_000 ? 1 : 0;
  const STEPS = ["Requested", "Approved", "Refunded"];
  return (
    <>
      <ol className="relative space-y-6 pl-10">
        <span
          aria-hidden
          className="absolute bottom-3 left-[15px] top-3 w-0.5 bg-line"
        />
        <motion.span
          aria-hidden
          className="absolute left-[15px] top-3 w-0.5 bg-success"
          initial={{ height: 0 }}
          animate={{ height: `${step * 50}%` }}
        />
        {STEPS.map((s, i) => (
          <li key={s} className="relative">
            <motion.span
              animate={i <= step ? { scale: [1, 1.25, 1] } : {}}
              className={`absolute -left-10 grid h-8 w-8 place-items-center rounded-full ${i <= step ? "bg-success text-white" : "bg-white text-muted ring-2 ring-line"}`}
            >
              {i <= step ? (
                <CheckIcon width={14} height={14} strokeWidth={3} />
              ) : (
                i + 1
              )}
            </motion.span>
            <p className={`font-bold ${i <= step ? "" : "text-muted"}`}>{s}</p>
            <p className="text-sm text-muted">
              {i === 0
                ? `${r.reason} · ${new Date(r.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`
                : i === 1
                  ? "Usually within 1 working day"
                  : "5 to 7 working days after approval"}
            </p>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-xs text-muted">
        We send an email and WhatsApp message at each step.
      </p>
    </>
  );
}

/* ═════════ S-21 Notifications ═════════ */
const N_TABS = [
  "All",
  "Classes",
  "Payments",
  "Grades",
  "Announcements",
] as const;
export function Notifications() {
  const { list, unread, markRead, markAll } = useNotifications();
  const [tab, setTab] = useState<(typeof N_TABS)[number]>("All");
  const shown = list.filter(
    (n) => tab === "All" || n.kind === (tab.toLowerCase() as Notice["kind"]),
  );
  const groups = [
    { label: "New", items: shown.filter((n) => !n.read) },
    { label: "Earlier", items: shown.filter((n) => n.read) },
  ].filter((g) => g.items.length);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          tabs={N_TABS}
          value={tab}
          onChange={setTab}
          label="Filter notifications"
        />
        <button
          onClick={markAll}
          disabled={!unread}
          className="min-h-11 rounded-pill px-4 text-sm font-bold text-brand-deep hover:bg-brand-soft disabled:text-muted disabled:hover:bg-transparent"
        >
          Mark all as read
        </button>
      </div>
      {groups.length ? (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.label} aria-label={g.label}>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
                {g.label}
              </h2>
              <div className="wob relative">
                <Glass most={32} />
                <motion.ul
                  layout
                  className="space-y-1 rounded-card p-2"
                >
                  <AnimatePresence initial={false}>
                    {g.items.map((n) => (
                      <motion.li
                        key={n.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                      >
                        <NoticeRow n={n} onOpen={() => markRead(n.id)} />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </motion.ul>
              </div>
            </section>
          ))}
        </div>
      ) : (
        <EmptyState
          title="All quiet here"
          body="Nothing in this filter yet. We will let you know when something comes up."
        />
      )}
      <p className="mt-6 text-center text-sm text-muted">
        Choose what reaches you by email and WhatsApp in{" "}
        <Link
          href="/dashboard/settings"
          className="font-bold text-ink underline underline-offset-2"
        >
          Settings
        </Link>
      </p>
    </>
  );
}
