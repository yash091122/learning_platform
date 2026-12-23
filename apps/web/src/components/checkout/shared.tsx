"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import type { Batch, Course, Tutor } from "@/lib/catalog";
import { HOLD_MS, quote, type Offer } from "@/lib/checkout";
import { dayPattern, istTime, rupees, shortDate } from "@/lib/site";
import {
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  LockIcon,
  ShieldIcon,
} from "../icons";
import { RollingDigits } from "../motion";
import { COURSE_ICONS } from "../site/course-tile";
import { Logo, WhatsAppButton } from "../site/shell";
import { Avatar } from "../ui";
import { MaintenanceGate } from "../system";

/* ───────── focused shell: logo, trust chip, no nav ───────── */
export function CheckoutShell({ children }: { children: ReactNode }) {
  return (
    <MaintenanceGate>
      <div className="relative min-h-dvh overflow-clip bg-[linear-gradient(180deg,var(--color-brand-soft),var(--color-app)_38rem)]">
        <span
          aria-hidden
          className="aurora-blob -right-40 -top-48 h-[50vmax] w-[50vmax] bg-violet/30"
        />
        <span aria-hidden className="grain" />
        <div className="relative mx-auto flex min-h-dvh max-w-[1200px] flex-col px-4 sm:px-8">
          <header className="flex items-center justify-between py-5">
            <Logo />
            <span className="inline-flex min-h-10 items-center gap-2 rounded-pill bg-white/70 px-4 text-sm font-bold text-ink/80 backdrop-blur">
              <LockIcon width={15} height={15} className="text-success" />{" "}
              Secure checkout
            </span>
          </header>
          <main id="main" className="flex-1 pb-36 pt-2 lg:pb-16">
            {children}
          </main>
          <footer className="hidden flex-wrap items-center justify-center gap-x-5 gap-y-1 pb-6 text-xs text-muted lg:flex">
            <span className="inline-flex items-center gap-1.5">
              <ShieldIcon width={14} height={14} /> Payments are processed by a
              PCI-DSS compliant gateway
            </span>
            <Link href="/terms" className="hover:text-ink hover:underline">
              Terms
            </Link>
            <Link
              href="/refund-policy"
              className="hover:text-ink hover:underline"
            >
              Refund policy
            </Link>
            <Link href="/help" className="hover:text-ink hover:underline">
              Help
            </Link>
          </footer>
        </div>
        <WhatsAppButton />
      </div>
    </MaintenanceGate>
  );
}

/* ───────── batch → coupon → pay ───────── */
const STEPS = ["Batch", "Coupon", "Pay"];
export function Steps({ current }: { current: number }) {
  return (
    <ol
      aria-label="Checkout steps"
      className="flex items-center gap-1.5 sm:gap-2"
    >
      {STEPS.map((s, i) => {
        const done = i < current;
        const on = i === current;
        return (
          <li
            key={s}
            className="flex items-center gap-1.5 sm:gap-2"
            aria-current={on ? "step" : undefined}
          >
            <span
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-pill px-3 text-xs font-bold transition-colors duration-500 sm:text-sm ${
                on
                  ? "bg-ink text-white"
                  : done
                    ? "bg-white text-ink"
                    : "bg-white/40 text-ink/50"
              }`}
            >
              <span
                className={`grid h-5 w-5 place-items-center rounded-full text-[10px] ${done ? "bg-mint text-ink" : on ? "bg-brand text-ink" : "bg-ink/10"}`}
              >
                {done ? (
                  <CheckIcon width={12} height={12} strokeWidth={3} />
                ) : (
                  i + 1
                )}
              </span>
              {s}
            </span>
            {i < STEPS.length - 1 && (
              <span
                aria-hidden
                className="relative h-0.5 w-4 overflow-hidden rounded-pill bg-ink/10 sm:w-8"
              >
                <motion.span
                  className="absolute inset-0 bg-ink"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: done ? 1 : 0 }}
                  style={{ originX: 0 }}
                  transition={{ duration: 0.6, delay: 0.2 * i }}
                />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export { useNow } from "@/lib/use-now";

export const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

/* ───────── seat hold: a ring that drains over 10 minutes ───────── */
export function HoldRing({ left, dark }: { left: number; dark?: boolean }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const urgent = left < 2 * 60 * 1000;
  return (
    <div
      className={`flex items-center gap-3 rounded-[22px] p-2.5 pr-4 ${urgent ? "bg-danger/15" : dark ? "bg-white/[0.07]" : "bg-ink/5"}`}
      role="timer"
      aria-live="off"
    >
      <svg
        viewBox="0 0 52 52"
        className="h-12 w-12 shrink-0 -rotate-90"
        aria-hidden
      >
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          strokeWidth="5"
          className={dark ? "stroke-white/10" : "stroke-ink/10"}
        />
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0, left) / HOLD_MS)}
          className={`transition-[stroke-dashoffset] duration-1000 ease-linear ${urgent ? "stroke-danger" : "stroke-brand"}`}
        />
      </svg>
      <div className="min-w-0">
        <p
          className={`text-[11px] font-bold uppercase tracking-wider ${dark ? "text-white/55" : "text-muted"}`}
        >
          Seat held for
        </p>
        <p
          className={`text-xl font-extrabold tabular-nums ${urgent ? "text-danger" : ""}`}
        >
          <RollingDigits value={mmss(left)} />
          <span className="sr-only">{mmss(left)} minutes</span>
        </p>
      </div>
    </div>
  );
}

/* ───────── order summary (charcoal featured card) ───────── */
export function OrderSummary({
  course,
  batch,
  tutor,
  offer,
  holdLeft,
  children,
}: {
  course: Course;
  batch: Batch;
  tutor?: Tutor;
  offer?: Offer | null;
  holdLeft?: number;
  children?: ReactNode;
}) {
  const Icon = COURSE_ICONS[course.icon];
  const q = quote(batch.pricePaise, offer);
  return (
    <motion.section
      aria-labelledby="summary-title"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 140, damping: 20 }}
      className="relative overflow-hidden rounded-card bg-ink p-5 text-white shadow-[0_30px_60px_-30px_rgb(43_45_51/0.7)] sm:p-6"
    >
      <span
        aria-hidden
        className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand/25 blur-3xl"
      />
      <span
        aria-hidden
        className="absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-violet/25 blur-3xl"
      />
      <div className="relative">
        <p
          className="text-xs font-bold uppercase tracking-wider text-white/50"
          id="summary-title"
        >
          Order summary
        </p>
        <div className="mt-4 flex items-start gap-3">
          <motion.span
            initial={{ rotate: -30, scale: 0.5 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 12,
              delay: 0.2,
            }}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-ink"
          >
            <Icon width={24} height={24} />
          </motion.span>
          <div className="min-w-0">
            <p className="text-lg font-extrabold leading-snug">
              {course.title}
            </p>
            {tutor && (
              <p className="mt-1.5 inline-flex items-center gap-2 text-sm text-white/70">
                <Avatar seed={tutor.avatarSeed} size={22} ring={false} />{" "}
                {tutor.name}
              </p>
            )}
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-2 text-sm">
          <div className="col-span-2 rounded-2xl bg-white/[0.07] px-3.5 py-2.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/50">
              <ClockIcon width={13} height={13} /> Live classes
            </dt>
            <dd className="mt-0.5 font-bold">
              {dayPattern(batch.days)} · {istTime(batch.time)} IST
            </dd>
          </div>
          <div className="rounded-2xl bg-white/[0.07] px-3.5 py-2.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/50">
              <CalendarIcon width={13} height={13} /> Starts
            </dt>
            <dd className="mt-0.5 font-bold">{shortDate(batch.start)}</dd>
          </div>
          <div className="rounded-2xl bg-white/[0.07] px-3.5 py-2.5">
            <dt className="text-[11px] font-bold uppercase tracking-wider text-white/50">
              Length
            </dt>
            <dd className="mt-0.5 font-bold">{batch.weeks} weeks</dd>
          </div>
        </dl>

        {holdLeft !== undefined && (
          <div className="mt-3">
            <HoldRing left={holdLeft} dark />
          </div>
        )}

        <PriceBreakup q={q} offer={offer} />
        {children}
      </div>
    </motion.section>
  );
}

function PriceBreakup({
  q,
  offer,
}: {
  q: ReturnType<typeof quote>;
  offer?: Offer | null;
}) {
  const row = "flex items-center justify-between gap-3 py-1.5";
  return (
    <div className="mt-5 border-t border-dashed border-white/15 pt-4 text-sm">
      <p className={row}>
        <span className="text-white/65">Course fee</span>
        <span className="font-semibold tabular-nums">{rupees(q.fee)}</span>
      </p>
      <motion.div
        initial={false}
        animate={{
          height: q.discount ? "auto" : 0,
          opacity: q.discount ? 1 : 0,
        }}
        className="overflow-hidden"
      >
        <p className={row}>
          <span className="text-mint">Coupon {offer?.code}</span>
          <span className="font-semibold tabular-nums text-mint">
            −{rupees(q.discount)}
          </span>
        </p>
      </motion.div>
      <p className={row}>
        <span className="text-white/65">Taxable value</span>
        <span className="font-semibold tabular-nums">{rupees(q.taxable)}</span>
      </p>
      <p className={row}>
        <span className="text-white/65">GST (18%)</span>
        <span className="font-semibold tabular-nums">{rupees(q.gst)}</span>
      </p>
      <div className="mt-2 flex items-end justify-between gap-3 border-t border-white/15 pt-3">
        <span>
          <span className="block font-bold">Total</span>
          <span className="text-[11px] text-white/50">GST included</span>
        </span>
        <span className="text-3xl font-extrabold tracking-tight">
          <RollingDigits value={rupees(q.total)} />
          <span className="sr-only">{rupees(q.total)}</span>
        </span>
      </div>
    </div>
  );
}

/* Small round badge used at the top of status/success/failed screens */
export function StatusMark({
  tone,
  children,
}: {
  tone: "success" | "danger" | "brand";
  children: ReactNode;
}) {
  const bg = { success: "bg-mint", danger: "bg-blush", brand: "bg-brand-soft" }[
    tone
  ];
  return (
    <motion.div
      initial={{ scale: 0, rotate: -40 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 220, damping: 13 }}
      className={`relative mx-auto grid h-24 w-24 place-items-center rounded-full ${bg} shadow-[0_20px_40px_-20px_rgb(43_45_51/0.5)]`}
    >
      {children}
    </motion.div>
  );
}

/* Drawn tick / cross for the status marks */
export function DrawnMark({ kind }: { kind: "check" | "cross" }) {
  const d = kind === "check" ? "M14 25l7 7 14-16" : "M16 16l16 16M32 16L16 32";
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden>
      <motion.path
        d={d}
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.6, delay: 0.35, ease: "easeOut" }}
      />
    </svg>
  );
}
