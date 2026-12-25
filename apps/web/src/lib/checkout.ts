/* Front-end stand-in for the checkout API (Part C UI only).
   The API owns the real rules: it prices the order, holds the seat atomically, creates the
   gateway order, verifies the signature and treats the webhook as the source of truth.
   Nothing here is trusted for price or access; it only lets the screens be clicked through. */

import { COURSES, getTutor, type Batch, type Course } from "./catalog";
import { BRAND, LOGO_SVG, rupees } from "./site";

export const HOLD_MS = 10 * 60 * 1000;
export const GST_RATE = 18; // prices are GST-inclusive

/* ───────── what is being bought ───────── */
export function checkoutItem(batchId: string) {
  for (const course of COURSES) {
    const batch = course.batches.find((b) => b.id === batchId);
    if (batch) return { course, batch, tutor: getTutor(course.tutor) };
  }
  return null;
}
export const allBatchIds = () => COURSES.flatMap((c) => c.batches.map((b) => b.id));

/* Other open batches of the same course, for the "batch full" state */
export const alternatives = (course: Course, batch: Batch) => course.batches.filter((b) => b.id !== batch.id && b.seatsLeft > 0);

/* ───────── offers ───────── */
export type Offer = { code: string; title: string; note: string; pct?: number; flatPaise?: number; minPaise?: number };
export const OFFERS: Offer[] = [
  { code: "PLACED10", title: "10% off", note: "On any course", pct: 10 },
  { code: "FIRST500", title: "₹500 off", note: "First course, above ₹2,999", flatPaise: 50000, minPaise: 299900 },
];

export function findOffer(code: string, pricePaise: number): { ok: true; offer: Offer } | { ok: false; msg: string } {
  const offer = OFFERS.find((o) => o.code === code.trim().toUpperCase());
  if (!offer) return { ok: false, msg: "That code is not valid. Check the spelling or pick an offer below." };
  if (offer.minPaise && pricePaise < offer.minPaise) return { ok: false, msg: `${offer.code} needs an order above ₹${offer.minPaise / 100 - 1}.` };
  return { ok: true, offer };
}

/* ───────── price breakup (the API returns this; never computed for real on the client) ───────── */
export function quote(pricePaise: number, offer?: Offer | null) {
  const discount = offer ? Math.min(pricePaise, offer.pct ? Math.round((pricePaise * offer.pct) / 100) : (offer.flatPaise ?? 0)) : 0;
  const total = pricePaise - discount;
  const taxable = Math.round((total * 100) / (100 + GST_RATE));
  return { fee: pricePaise, discount, taxable, gst: total - taxable, total };
}

/* ───────── orders ───────── */
export type OrderStatus = "created" | "processing" | "paid" | "failed";
export type FailReason = "declined" | "cancelled" | "timeout";
export type Order = {
  id: string;
  batchId: string;
  holdUntil: number;
  coupon: string | null;
  totalPaise: number;
  status: OrderStatus;
  method?: string;
  payer?: { name: string; email: string; phone: string };
  resolveAt?: number; // mock webhook arrival
  outcome?: "paid" | "failed" | "pending";
  reason?: FailReason;
  paidAt?: number;
};

const KEY = "orders";
const read = (): Record<string, Order> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
};
const write = (all: Record<string, Order>) => localStorage.setItem(KEY, JSON.stringify(all));

export const getOrder = (id: string): Order | null => read()[id] ?? null;
export const saveOrder = (o: Order) => write({ ...read(), [o.id]: o });
export const latestOrderFor = (batchId: string) =>
  Object.values(read())
    .filter((o) => o.batchId === batchId)
    .sort((a, b) => b.holdUntil - a.holdUntil)[0] ?? null;

/* Reuse a live hold (one payment = one enrollment); otherwise hold a fresh seat for 10 minutes */
export function holdSeat(batchId: string, totalPaise: number, fresh = false): Order {
  const cur = latestOrderFor(batchId);
  if (cur && (cur.status === "paid" || cur.status === "processing")) return cur;
  if (cur && !fresh && cur.holdUntil > Date.now()) return cur;
  const order: Order = {
    id: `ord_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    batchId,
    holdUntil: Date.now() + HOLD_MS,
    coupon: null,
    totalPaise,
    status: "created",
  };
  saveOrder(order);
  return order;
}

/* Test-mode gateway: these values pick the result, so every screen can be reached */
export const TEST_VALUES = { fail: "fail@upi", slow: "slow@upi", failCard: "4000 0000 0000 0002" };
export function submitPayment(order: Order, method: string, detail: string): Order {
  const d = detail.trim().toLowerCase();
  const outcome = d === TEST_VALUES.fail || d.replace(/\s/g, "") === TEST_VALUES.failCard.replace(/\s/g, "") ? "failed" : d === TEST_VALUES.slow ? "pending" : "paid";
  const next: Order = { ...order, status: "processing", method, outcome, resolveAt: Date.now() + 4500 };
  saveOrder(next);
  return next;
}

/* What the status page's poll would get back from GET /orders/:id */
export function pollOrder(id: string): Order | null {
  const o = getOrder(id);
  if (!o || o.status !== "processing" || !o.resolveAt || Date.now() < o.resolveAt || o.outcome === "pending") return o;
  const next: Order = o.outcome === "paid" ? { ...o, status: "paid", paidAt: Date.now() } : { ...o, status: "failed", reason: "declined" };
  saveOrder(next);
  return next;
}

export function cancelPayment(order: Order) {
  const next: Order = { ...order, status: "failed", reason: "cancelled" };
  saveOrder(next);
  return next;
}

/* Back to a payable state after a failure; the seat hold is unchanged */
export function retryOrder(order: Order) {
  const next: Order = { ...order, status: "created", outcome: undefined, reason: undefined, resolveAt: undefined };
  saveOrder(next);
  return next;
}

/* ───────── dates ───────── */
const DAY_CODES = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

/* First class on or after the start date that falls on a batch day, as an IST instant */
export function firstClass(batch: Batch) {
  const d = new Date(`${batch.start}T${batch.time}:00+05:30`);
  for (let i = 0; i < 7 && !batch.days.includes(new Date(d.getTime() + 5.5 * 3600e3).getUTCDay()); i++) d.setUTCDate(d.getUTCDate() + 1);
  return d;
}

const icsStamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function calendarFile(course: Course, batch: Batch) {
  const start = firstClass(batch);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//placement//batch//EN",
    "BEGIN:VEVENT",
    `UID:${batch.id}@placement`,
    `DTSTAMP:${icsStamp(new Date())}`,
    `DTSTART:${icsStamp(start)}`,
    `DTEND:${icsStamp(end)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${batch.days.map((d) => DAY_CODES[d]).join(",")};COUNT=${batch.days.length * batch.weeks}`,
    `SUMMARY:Live class: ${course.title}`,
    "DESCRIPTION:Join from your dashboard. Join opens 10 minutes before class.",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function download(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* Tax invoice as a standalone HTML file (the API renders the real PDF). Prices are GST-inclusive. */
const escHtml = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export function invoiceHtml(i: { no: string; orderId: string; name: string; course: string; amountPaise: number; method: string }) {
  const taxable = Math.round((i.amountPaise * 100) / (100 + GST_RATE));
  return `<!doctype html><meta charset="utf-8"><title>${escHtml(i.no)}</title><body style="font-family:system-ui,sans-serif;max-width:640px;margin:40px auto">
${LOGO_SVG}<h1 style="margin-top:8px">${escHtml(BRAND)}</h1><p>Tax invoice ${escHtml(i.no)} · ${escHtml(i.orderId)}</p><p><b>Billed to</b> ${escHtml(i.name)}</p><p>${escHtml(i.course)}</p>
<table style="width:100%" cellpadding="6"><tr><td>Taxable value</td><td align="right">${rupees(taxable)}</td></tr>
<tr><td>GST (${GST_RATE}%)</td><td align="right">${rupees(i.amountPaise - taxable)}</td></tr>
<tr style="font-weight:700"><td>Total paid</td><td align="right">${rupees(i.amountPaise)}</td></tr></table><p>Paid by ${escHtml(i.method)}</p></body>`;
}
