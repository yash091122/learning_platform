"use client";

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { calendarFile, checkoutItem, download, firstClass, getOrder, pollOrder, quote, retryOrder, OFFERS, type Order } from "@/lib/checkout";
import { BRAND, CONTACT, dayPattern, istTime, LOGO_SVG, rupees, shortDate } from "@/lib/site";
import { CalendarIcon, CheckIcon, FileIcon, WhatsAppIcon } from "../icons";
import { Button, ButtonLink, EmptyState } from "../kit";
import { burstConfetti, RollingDigits } from "../motion";
import { DrawnMark, mmss, StatusMark, useNow } from "./shared";
import { Glass } from "../glass";

/* Read ?order= and load it from the (mock) API once on the client */
function useOrder() {
  const id = useSearchParams().get("order") ?? "";
  const [state, setState] = useState<{ order: Order | null; ready: boolean }>({ order: null, ready: false });
  useEffect(() => {
    const t = setTimeout(() => setState({ order: getOrder(id), ready: true }), 0);
    return () => clearTimeout(t);
  }, [id]);
  return { ...state, setOrder: (order: Order | null) => setState({ order, ready: true }) };
}

function Missing() {
  return (
    <div className="mx-auto max-w-lg pt-8">
      <EmptyState
        title="We could not find that order"
        body="The link may be old. If money left your account, it will show in your payments within a few minutes."
        action={<ButtonLink href="/dashboard/courses">Go to my courses</ButtonLink>}
      />
    </div>
  );
}

function Loading() {
  return (
    <div className="mx-auto max-w-lg pt-10" aria-busy="true" aria-label="Loading">
      <div className="skeleton mx-auto h-24 w-24 rounded-full" />
      <div className="skeleton mx-auto mt-6 h-9 w-72 rounded-2xl" />
      <div className="skeleton mt-8 h-64 rounded-card" />
    </div>
  );
}

/* ═════════ C-02 Processing ═════════ */
export function PaymentStatus() {
  const router = useRouter();
  const { order, ready, setOrder } = useOrder();
  const now = useNow();
  const [startedAt, setStartedAt] = useState(0);

  // poll every 3 seconds until the webhook has landed
  useEffect(() => {
    if (!order) return;
    const id = order.id;
    const check = () => {
      const o = pollOrder(id);
      if (!o) return;
      if (o.status === "paid") router.replace(`/checkout/success?order=${o.id}`);
      else if (o.status === "failed") router.replace(`/checkout/failed?order=${o.id}`);
      else if (o.status === "created") router.replace(`/checkout/${o.batchId}`);
      else setOrder(o);
    };
    const first = setTimeout(() => {
      setStartedAt((s) => s || Date.now());
      check();
    }, 0);
    const t = setInterval(check, 3000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- poll is keyed by the order id only
  }, [order?.id, router]);

  if (!ready) return <Loading />;
  if (!order) return <Missing />;

  const slow = startedAt > 0 && now - startedAt > 60_000;
  const steps = [
    { label: "Payment sent to your bank", done: true },
    { label: "Waiting for the bank to confirm", done: false, active: true },
    { label: "Seat confirmed and class links sent", done: false },
  ];

  return (
    <div className="mx-auto max-w-lg pt-6 text-center" aria-live="polite">
      <div className="relative mx-auto h-28 w-28">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            aria-hidden
            className="absolute inset-0 rounded-full border-2 border-brand"
            initial={{ scale: 0.6, opacity: 0.8 }}
            animate={{ scale: 1.6, opacity: 0 }}
            transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8, ease: "easeOut" }}
          />
        ))}
        <span className="absolute inset-3 grid place-items-center rounded-full bg-ink text-2xl font-extrabold text-brand">₹</span>
        <svg viewBox="0 0 112 112" className="absolute inset-0 animate-spin [animation-duration:1.6s]" aria-hidden>
          <circle cx="56" cy="56" r="52" fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray="70 260" className="stroke-brand" />
        </svg>
      </div>

      <h1 className="mt-8 text-[clamp(1.75rem,1.4rem+1.4vw,2.4rem)] font-extrabold tracking-tight">{slow ? "Still checking…" : "Confirming your payment"}</h1>
      <p className="mt-2 text-muted">
        {slow ? "Your bank is taking longer than usual. You do not need to pay again; we will email you as soon as it confirms." : "This usually takes a few seconds. Please keep this page open and do not pay again."}
      </p>

      <div className="wob relative mt-8">
        <Glass most={32} />
        <ol className="space-y-2 rounded-card p-4 text-left">
          {steps.map((s, i) => (
            <motion.li
              key={s.label}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + i * 0.12 }}
              className="flex items-center gap-3 rounded-2xl px-2 py-2"
            >
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${s.done ? "bg-mint" : s.active ? "bg-brand-soft" : "bg-ink/5"}`}>
                {s.done ? (
                  <CheckIcon width={15} height={15} strokeWidth={3} />
                ) : s.active ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-deep border-r-transparent" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-ink/25" />
                )}
              </span>
              <span className={`font-semibold ${s.done || s.active ? "" : "text-muted"}`}>{s.label}</span>
            </motion.li>
          ))}
        </ol>
      </div>

      <AnimatePresence>
        {slow && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/contact" variant="dark">
              Contact support
            </ButtonLink>
            <ButtonLink href="/dashboard" variant="ghost">
              Go to dashboard
            </ButtonLink>
          </motion.div>
        )}
      </AnimatePresence>
      <p className="mt-5 text-xs text-muted">Order {order.id}</p>
    </div>
  );
}

/* ═════════ C-03 Success ═════════ */
export function PaymentSuccess() {
  const router = useRouter();
  const { order, ready } = useOrder();
  const now = useNow();

  useEffect(() => {
    if (!ready) return;
    if (order && order.status !== "paid") router.replace(`/checkout/status?order=${order.id}`);
    if (order?.status === "paid") {
      const t = setTimeout(() => {
        burstConfetti(window.innerWidth / 2, window.innerHeight * 0.25, 60);
        setTimeout(() => burstConfetti(window.innerWidth * 0.2, window.innerHeight * 0.4, 30), 350);
        setTimeout(() => burstConfetti(window.innerWidth * 0.8, window.innerHeight * 0.4, 30), 600);
      }, 400);
      return () => clearTimeout(t);
    }
  }, [ready, order, router]);

  if (!ready) return <Loading />;
  const item = order && checkoutItem(order.batchId);
  if (!order || !item) return <Missing />;
  if (order.status !== "paid") return <Loading />;

  const { course, batch, tutor } = item;
  const first = firstClass(batch);
  const left = now ? first.getTime() - now : 0;
  const firstName = order.payer?.name.split(" ")[0] ?? "there";

  return (
    <div className="mx-auto max-w-3xl pt-2">
      <div className="text-center">
        <StatusMark tone="success">
          <DrawnMark kind="check" />
        </StatusMark>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mt-6 font-hand text-2xl text-brand-deep">
          payment received
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-1 text-[clamp(2rem,1.5rem+2vw,3rem)] font-extrabold leading-[1.05] tracking-[-0.03em]"
        >
          You&apos;re in, {firstName}!
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mx-auto mt-2 max-w-md text-muted">
          Your seat is confirmed. We have emailed your receipt and sent the class details on WhatsApp.
        </motion.p>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-5">
        {/* countdown */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 140, damping: 20, delay: 0.6 }}
          className="relative overflow-hidden rounded-card bg-ink p-5 text-white sm:p-6 md:col-span-3"
          aria-label="First class"
        >
          <span aria-hidden className="absolute -right-14 -top-14 h-48 w-48 rounded-full bg-brand/30 blur-3xl" />
          <p className="relative text-xs font-bold uppercase tracking-wider text-white/55">First class in</p>
          <Countdown ms={left} />
          <p className="relative mt-4 text-sm text-white/70">
            {shortDate(batch.start)} · {dayPattern(batch.days)} at {istTime(batch.time)} IST
          </p>
          <div className="relative mt-5 flex flex-wrap gap-2">
            <Button
              variant="light"
              onClick={() => download(`${course.slug}-classes.ics`, calendarFile(course, batch), "text/calendar")}
            >
              <CalendarIcon width={17} height={17} /> Add to calendar
            </Button>
          </div>
        </motion.section>

        {/* receipt */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 140, damping: 20, delay: 0.7 }}
          className="wob relative rounded-card p-5 sm:p-6 md:col-span-2"
          aria-label="Order summary"
        >
          <Glass most={32} />
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Order summary</p>
          <p className="mt-2 font-extrabold leading-snug">{course.title}</p>
          <p className="text-sm text-muted">with {tutor?.name}</p>
          <dl className="mt-4 space-y-2 text-sm">
            <Row k="Paid" v={rupees(order.totalPaise)} strong />
            <Row k="Method" v={order.method ?? "—"} />
            {order.coupon && <Row k="Coupon" v={order.coupon} />}
            <Row k="Order" v={order.id} />
          </dl>
          <Button variant="ghost" className="mt-4 w-full" onClick={() => download(`invoice-${order.id}.html`, invoiceHtml(order), "text/html")}>
            <FileIcon width={17} height={17} /> Download invoice
          </Button>
        </motion.section>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.85 }}
        className="mt-4 flex flex-col items-center gap-4 rounded-card border-[1.5px] border-success/30 bg-mint/30 p-5 sm:flex-row"
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-success text-white">
          <WhatsAppIcon width={24} height={24} />
        </span>
        <div className="flex-1 text-center sm:text-left">
          <p className="font-extrabold">Join your batch group</p>
          <p className="text-sm text-ink/70">Class reminders, notes and quick doubts with batchmates.</p>
        </div>
        <a
          href={CONTACT.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center rounded-pill bg-ink px-6 font-bold text-white"
        ><Liquid />
          Join the group
        </a>
      </motion.div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="mt-8 text-center">
        <ButtonLink href="/dashboard" size="lg" arrow>
          Go to dashboard
        </ButtonLink>
      </motion.div>
    </div>
  );
}

function Countdown({ ms }: { ms: number }) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const parts = [
    { v: Math.floor(s / 86400), l: "days" },
    { v: Math.floor((s % 86400) / 3600), l: "hrs" },
    { v: Math.floor((s % 3600) / 60), l: "min" },
    { v: s % 60, l: "sec" },
  ];
  return (
    <div className="relative mt-3 grid grid-cols-4 gap-2" role="timer" aria-label={`${parts[0].v} days ${parts[1].v} hours ${parts[2].v} minutes`}>
      {parts.map((p) => (
        <div key={p.l} className="rounded-2xl bg-white/[0.08] px-2 py-3 text-center">
          <p className="text-[clamp(1.5rem,1.1rem+1.6vw,2.25rem)] font-extrabold leading-none tracking-tight">
            <RollingDigits value={String(p.v).padStart(2, "0")} />
          </p>
          <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-white/50">{p.l}</p>
        </div>
      ))}
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted">{k}</dt>
      <dd className={`truncate tabular-nums ${strong ? "text-lg font-extrabold" : "font-semibold"}`}>{v}</dd>
    </div>
  );
}

/* Printable invoice. The API generates the real GST invoice PDF. */
function invoiceHtml(order: Order) {
  const item = checkoutItem(order.batchId)!;
  const q = quote(item.batch.pricePaise, OFFERS.find((o) => o.code === order.coupon));
  const row = (k: string, v: string) => `<tr><td>${k}</td><td style="text-align:right">${v}</td></tr>`;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return `<!doctype html><meta charset="utf-8"><title>Invoice ${order.id}</title>
<body style="font-family:system-ui,sans-serif;max-width:640px;margin:40px auto;color:#1a0509">
${LOGO_SVG}<h1 style="margin:8px 0 0">${esc(BRAND)}</h1><p>Tax invoice · ${order.id}<br>${new Date(order.paidAt ?? Date.now()).toLocaleString("en-IN")}</p>
<p><b>Billed to</b><br>${esc(order.payer?.name ?? "")}<br>${esc(order.payer?.email ?? "")}<br>+91 ${esc(order.payer?.phone ?? "")}</p>
<p><b>${esc(item.course.title)}</b><br>${dayPattern(item.batch.days)} · ${istTime(item.batch.time)} IST · starts ${shortDate(item.batch.start)}</p>
<table style="width:100%;border-collapse:collapse" cellpadding="6">
${row("Course fee", rupees(q.fee))}${q.discount ? row(`Coupon ${order.coupon}`, "−" + rupees(q.discount)) : ""}
${row("Taxable value", rupees(q.taxable))}${row("GST (18%)", rupees(q.gst))}
<tr style="border-top:2px solid #1a0509;font-weight:700"><td>Total paid</td><td style="text-align:right">${rupees(q.total)}</td></tr></table>
<p style="color:#6b474c;font-size:12px">Paid by ${esc(order.method ?? "")}. ${esc(CONTACT.address)}</p></body>`;
}

/* ═════════ C-04 Failed ═════════ */
const REASONS = {
  declined: "Your bank declined the payment.",
  cancelled: "The payment window was closed before it finished.",
  timeout: "The bank did not confirm in time.",
} as const;

export function PaymentFailed() {
  const router = useRouter();
  const { order, ready } = useOrder();
  const now = useNow();
  const paid = order?.status === "paid";
  useEffect(() => {
    if (paid && order) router.replace(`/checkout/success?order=${order.id}`);
  }, [paid, order, router]);

  if (!ready || paid) return <Loading />;
  if (!order) return <Missing />;

  const left = now ? order.holdUntil - now : 1;
  const held = left > 0;

  return (
    <div className="mx-auto max-w-lg pt-2 text-center">
      <StatusMark tone="danger">
        <DrawnMark kind="cross" />
      </StatusMark>
      <h1 className="mt-6 text-[clamp(1.75rem,1.4rem+1.4vw,2.4rem)] font-extrabold tracking-tight">Payment didn&apos;t go through</h1>
      <p className="mt-2 text-muted">
        {REASONS[order.reason ?? "declined"]} No money was taken. If your account shows a debit, it is returned automatically within 5 to 7 working days.
      </p>

      <motion.p
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.3 }}
        className={`mt-5 inline-flex min-h-10 items-center gap-2 rounded-pill px-4 text-sm font-bold ${held ? "bg-white" : "bg-danger/10 text-danger"}`}
      >
        {held ? (
          <>
            Seat still held for <span className="tabular-nums">{mmss(left)}</span>
          </>
        ) : (
          "Your seat hold has ended"
        )}
      </motion.p>

      <div className="mt-6">
        <Button
          size="lg"
          arrow
          className="w-full sm:w-auto"
          onClick={() => {
            if (held) retryOrder(order);
            router.push(`/checkout/${order.batchId}`);
          }}
        >
          {held ? "Try again" : "Hold a seat again"}
        </Button>
      </div>

      <div className="wob relative mt-8 rounded-card p-5 text-left">
        <Glass most={32} />
        <p className="font-hand text-2xl leading-none text-brand-deep">quick tip</p>
        <p className="mt-2 text-sm text-ink/80">
          Try a different method. UPI usually goes through first time. For cards, check that online payments are switched on in your bank app.
        </p>
      </div>
      <p className="mt-6 text-sm text-muted">
        Still stuck?{" "}
        <Link href="/contact" className="font-bold text-ink underline underline-offset-2">
          Contact support
        </Link>{" "}
        or{" "}
        <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" className="font-bold text-ink underline underline-offset-2">
          chat on WhatsApp
        </a>
        . Order {order.id}
      </p>
    </div>
  );
}
