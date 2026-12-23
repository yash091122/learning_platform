"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Batch, Course, Tutor } from "@/lib/catalog";
import { alternatives, findOffer, holdSeat, OFFERS, quote, saveOrder, type Offer, type Order } from "@/lib/checkout";
import { DEMO } from "@/lib/mock-auth";
import { dayPattern, istTime, rupees, shortDate } from "@/lib/site";
import { fieldErrors, payerSchema } from "@/lib/validation";
import { CheckIcon, ClockIcon, CloseIcon, LockIcon, SparkIcon } from "../icons";
import { Button, ButtonLink, Checkbox, EmptyState, Field, SeatsBar } from "../kit";
import { burstConfetti } from "../motion";
import { Gateway } from "./gateway";
import { OrderSummary, Steps, useNow } from "./shared";

type Props = { course: Course; batch: Batch; tutor?: Tutor };

export function Checkout({ course, batch, tutor }: Props) {
  const router = useRouter();
  const now = useNow();
  const [order, setOrder] = useState<Order | null>(null);

  // hold a seat (or pick up the live hold) once on the client
  useEffect(() => {
    if (batch.seatsLeft === 0) return;
    const t = setTimeout(() => {
      const o = holdSeat(batch.id, batch.pricePaise);
      if (o.status === "paid") return router.replace(`/checkout/success?order=${o.id}`);
      if (o.status === "processing") return router.replace(`/checkout/status?order=${o.id}`);
      setOrder(o);
    }, 0);
    return () => clearTimeout(t);
  }, [batch, router]);

  if (batch.seatsLeft === 0) return <BatchFull course={course} batch={batch} />;
  if (!order || !now) return <CheckoutSkeleton />;

  const left = order.holdUntil - now;
  if (left <= 0 && order.status !== "paid") {
    return (
      <HoldExpired
        onRetry={() => {
          // re-checks seats on the server and starts a fresh 10-minute hold
          setOrder(holdSeat(batch.id, batch.pricePaise, true));
        }}
      />
    );
  }

  return <CheckoutForm course={course} batch={batch} tutor={tutor} order={order} holdLeft={left} onOrder={setOrder} />;
}

/* ═════════ the form ═════════ */
function CheckoutForm({ course, batch, tutor, order, holdLeft, onOrder }: Props & { order: Order; holdLeft: number; onOrder: (o: Order) => void }) {
  const [offer, setOffer] = useState<Offer | null>(() => (order.coupon ? (OFFERS.find((o) => o.code === order.coupon) ?? null) : null));
  const [payer, setPayer] = useState({ name: "Aarav Verma", email: DEMO.email, phone: "9876543210", terms: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [paying, setPaying] = useState(false);
  const q = quote(batch.pricePaise, offer);
  const failed = order.status === "failed";

  const setCoupon = (o: Offer | null) => {
    setOffer(o);
    const next = { ...order, coupon: o?.code ?? null, totalPaise: quote(batch.pricePaise, o).total };
    saveOrder(next);
    onOrder(next);
  };

  const pay = (e: FormEvent) => {
    e.preventDefault();
    const r = payerSchema.safeParse(payer);
    if (!r.success) {
      const errs = fieldErrors(r.error);
      setErrors(errs);
      document.getElementById(`payer-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    setErrors({});
    const next = { ...order, payer: { name: payer.name, email: payer.email, phone: payer.phone } };
    saveOrder(next);
    onOrder(next);
    setPaying(true);
  };

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Steps current={offer ? 2 : 1} />
          <h1 className="mt-5 text-[clamp(1.9rem,1.4rem+1.8vw,2.75rem)] font-extrabold leading-[1.05] tracking-[-0.03em]">
            Almost there<span className="text-brand">.</span>
          </h1>
          <p className="mt-2 text-muted">Pick an offer, check your details and pay. Takes about a minute.</p>
        </div>
      </motion.div>

      <AnimatePresence>
        {failed && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            role="alert"
            className="mt-5 overflow-hidden rounded-2xl border-[1.5px] border-danger/30 bg-danger/10 px-4 py-3 text-sm font-semibold"
          >
            Your last payment did not go through. No money was taken. Your seat is still held, so try again or use another method.
          </motion.p>
        )}
      </AnimatePresence>

      <form onSubmit={pay} noValidate className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <div className="lg:sticky lg:top-6 lg:order-2">
          <OrderSummary course={course} batch={batch} tutor={tutor} offer={offer} holdLeft={holdLeft}>
            <div className="mt-5 hidden lg:block">
              <PayButton total={q.total} loading={paying} />
              <PayBadges />
            </div>
          </OrderSummary>
        </div>

        <div className="space-y-5 lg:order-1">
          <CouponCard pricePaise={batch.pricePaise} offer={offer} onChange={setCoupon} />

          <Card n={2} title="Your details" sub="Receipts and class links go here.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="payer-name"
                label="Full name"
                autoComplete="name"
                value={payer.name}
                error={errors.name}
                onChange={(e) => setPayer({ ...payer, name: e.target.value })}
                className="sm:col-span-2"
              />
              <Field
                id="payer-email"
                label="Email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={payer.email}
                error={errors.email}
                onChange={(e) => setPayer({ ...payer, email: e.target.value })}
              />
              <Field
                id="payer-phone"
                label="Phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                prefix="+91"
                value={payer.phone}
                error={errors.phone}
                onChange={(e) => setPayer({ ...payer, phone: e.target.value.replace(/\D/g, "") })}
              />
            </div>
          </Card>

          <Card n={3} title="Pay securely" sub="UPI, cards, netbanking, wallets and EMI.">
            <Checkbox
              id="payer-terms"
              checked={payer.terms}
              error={errors.terms}
              onChange={(v) => setPayer({ ...payer, terms: v })}
              label={
                <>
                  I agree to the{" "}
                  <Link href="/terms" target="_blank" className="font-bold underline underline-offset-2">
                    terms
                  </Link>{" "}
                  and the{" "}
                  <Link href="/refund-policy" target="_blank" className="font-bold underline underline-offset-2">
                    refund policy
                  </Link>
                  .
                </>
              }
            />
            <ul className="mt-4 grid gap-2 text-sm text-muted sm:grid-cols-3">
              {["Full refund within 7 days", "Recordings for 6 months", "Certificate on completion"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-mint text-ink">
                    <CheckIcon width={11} height={11} strokeWidth={3} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* mobile / tablet: sticky pay bar */}
        <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-app/90 px-4 pt-3 backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-[1200px] items-center gap-3 pb-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Total</p>
              <p className="text-xl font-extrabold tabular-nums">{rupees(q.total)}</p>
            </div>
            <div className="flex-1">
              <PayButton total={q.total} loading={paying} compact />
            </div>
          </div>
        </div>
      </form>

      <Gateway open={paying} order={order} total={q.total} onClose={() => setPaying(false)} />
    </>
  );
}

function PayButton({ total, loading, compact }: { total: number; loading: boolean; compact?: boolean }) {
  return (
    <Button type="submit" size="lg" loading={loading} className="w-full">
      {!loading && <LockIcon width={17} height={17} />}
      {compact ? "Pay now" : `Pay ${rupees(total)}`}
    </Button>
  );
}

function PayBadges() {
  return (
    <p className="mt-3 flex flex-wrap justify-center gap-1.5 text-[11px] font-bold text-white/60">
      {["UPI", "Cards", "Netbanking", "Wallets", "EMI"].map((m) => (
        <span key={m} className="rounded-pill bg-white/[0.08] px-2.5 py-1">
          {m}
        </span>
      ))}
    </p>
  );
}

function Card({ n, title, sub, children }: { n: number; title: string; sub: string; children: ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 140, damping: 20, delay: 0.08 * n }}
      className="rounded-card border-[1.5px] border-white bg-white/75 p-5 shadow-[0_18px_40px_-30px_rgb(43_45_51/0.4)] backdrop-blur sm:p-6"
    >
      <header className="mb-5 flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-sm font-extrabold text-white">{n}</span>
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
          <p className="text-sm text-muted">{sub}</p>
        </div>
      </header>
      {children}
    </motion.section>
  );
}

/* ═════════ coupon: input + tappable offer tickets ═════════ */
function CouponCard({ pricePaise, offer, onChange }: { pricePaise: number; offer: Offer | null; onChange: (o: Offer | null) => void }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<string | undefined>();
  const [checking, setChecking] = useState(false);
  const btn = useRef<HTMLDivElement>(null);

  const apply = async (value: string) => {
    if (!value.trim()) return setMsg("Type a code or pick an offer below");
    setChecking(true);
    await new Promise((r) => setTimeout(r, 450)); // the API validates the code
    setChecking(false);
    const r = findOffer(value, pricePaise);
    if (!r.ok) return setMsg(r.msg);
    setMsg(undefined);
    setCode("");
    onChange(r.offer);
    const box = btn.current?.getBoundingClientRect();
    if (box) burstConfetti(box.left + box.width / 2, box.top + box.height / 2, 28);
  };

  return (
    <Card n={1} title="Offers" sub="One coupon per order.">
      <div ref={btn}>
        <AnimatePresence mode="wait" initial={false}>
          {offer ? (
            <motion.div
              key="applied"
              initial={{ opacity: 0, scale: 0.94, rotate: -1.5 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              className="ticket flex items-center gap-3 bg-mint/60 p-3 pl-4"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-success">
                <SparkIcon width={20} height={20} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-extrabold">
                  {offer.code} applied <span className="font-semibold text-ink/70">· {offer.title}</span>
                </p>
                <p className="text-sm font-semibold text-ink/70">You save {rupees(quote(pricePaise, offer).discount)}</p>
              </div>
              <button
                type="button"
                onClick={() => onChange(null)}
                className="inline-flex min-h-11 items-center gap-1 rounded-pill px-3 text-sm font-bold hover:bg-white/60"
                aria-label={`Remove coupon ${offer.code}`}
              >
                <CloseIcon width={16} height={16} /> Remove
              </button>
            </motion.div>
          ) : (
            <motion.div key="entry" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="flex gap-2">
                <Field
                  label="Coupon code"
                  className="flex-1"
                  value={code}
                  autoCapitalize="characters"
                  error={msg}
                  placeholder="e.g. PLACED10"
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void apply(code);
                    }
                  }}
                />
                <Button type="button" variant="dark" loading={checking} className="mt-[26px] shrink-0" onClick={() => void apply(code)}>
                  Apply
                </Button>
              </div>
              <p className="mb-2 mt-4 text-xs font-bold uppercase tracking-wider text-muted">Available offers</p>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {OFFERS.map((o, i) => {
                  const ok = !o.minPaise || pricePaise >= o.minPaise;
                  return (
                    <motion.li key={o.code} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.08 }}>
                      <button
                        type="button"
                        disabled={!ok}
                        onClick={() => void apply(o.code)}
                        className="ticket group flex min-h-16 w-full items-center gap-3 bg-brand-soft p-3 pl-4 text-left transition-transform duration-300 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-extrabold">{o.title}</span>
                          <span className="block text-xs text-ink/65">{ok ? o.note : `Needs an order above ₹${(o.minPaise ?? 0) / 100 - 1}`}</span>
                        </span>
                        <span className="rounded-pill border-[1.5px] border-dashed border-brand-deep/50 bg-white px-2.5 py-1 text-xs font-extrabold tracking-wider text-brand-deep transition-colors group-hover:bg-brand group-hover:text-ink">
                          {o.code}
                        </span>
                      </button>
                    </motion.li>
                  );
                })}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Card>
  );
}

/* ═════════ states ═════════ */
function CheckoutSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading checkout">
      <div className="skeleton h-9 w-64 rounded-pill" />
      <div className="skeleton mt-5 h-12 w-72 rounded-2xl" />
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="skeleton h-[520px] rounded-card lg:order-2" />
        <div className="space-y-5">
          <div className="skeleton h-56 rounded-card" />
          <div className="skeleton h-64 rounded-card" />
        </div>
      </div>
    </div>
  );
}

function HoldExpired({ onRetry }: { onRetry: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-lg pt-10 text-center">
      <motion.span
        animate={{ rotate: [0, -12, 12, 0] }}
        transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 1.5 }}
        className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-butter text-ink"
      >
        <ClockIcon width={36} height={36} />
      </motion.span>
      <h1 className="mt-5 text-3xl font-extrabold tracking-tight">Your seat hold ran out</h1>
      <p className="mt-2 text-muted">We held the seat for 10 minutes and then released it for others. Nothing was charged. If seats are still open you can grab one again.</p>
      <Button size="lg" className="mt-6" onClick={onRetry} arrow>
        Hold a seat again
      </Button>
    </motion.div>
  );
}

function BatchFull({ course, batch }: { course: Course; batch: Batch }) {
  const alts = alternatives(course, batch);
  return (
    <div className="mx-auto max-w-2xl pt-4">
      <EmptyState
        title="This batch is full"
        body={`Every seat in the ${dayPattern(batch.days)} batch is taken. ${alts.length ? "Another batch of this course still has seats." : "New batches open often. Join the waitlist on the course page."}`}
        action={<ButtonLink href={`/courses/${course.slug}`} variant="ghost">Back to the course</ButtonLink>}
      />
      {alts.length > 0 && (
        <ul className="mt-5 space-y-3">
          {alts.map((b) => (
            <li key={b.id} className="flex flex-col gap-4 rounded-card border-[1.5px] border-white bg-white/80 p-5 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-extrabold">
                  {dayPattern(b.days)} · {istTime(b.time)} IST
                </p>
                <p className="text-sm text-muted">
                  Starts {shortDate(b.start)} · {rupees(b.pricePaise)}
                </p>
                <div className="mt-3 max-w-xs">
                  <SeatsBar left={b.seatsLeft} total={b.seatsTotal} />
                </div>
              </div>
              <ButtonLink href={`/checkout/${b.id}`} arrow>
                Pick this batch
              </ButtonLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

