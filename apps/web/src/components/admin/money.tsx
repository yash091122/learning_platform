"use client";

/* AD-10 Payments, AD-11 Refunds, AD-12 Coupons, AD-13 Payouts.
   The gateway webhook is the source of truth; these screens only ask the API to re-check or act. */

import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import {
  adminTutors,
  COURSES_FOR_COUPONS,
  couponState,
  coupons as couponSeed,
  getABatch,
  getUser,
  makeStatement,
  orders as orderSeed,
  refundRule,
  refunds as refundSeed,
  statements as statementSeed,
  type AOrder,
  type ARefund,
  type Coupon,
  type OrderStatus,
  type Statement,
} from "@/lib/admin";
import { download, invoiceHtml, quote } from "@/lib/checkout";
import { rupees } from "@/lib/site";
import { useNow } from "@/lib/use-now";
import { CheckIcon, FileIcon, LockIcon, PlusIcon } from "../icons";
import { Button, Checkbox, Dialog, EmptyState, Field, SelectField, TextArea, useToast } from "../kit";
import { Bar, Chip, PageHead, Panel, PillTabs, SearchBox } from "../student/kit";
import { Segmented, Toggle } from "../ui";
import { ago, Confirm, csv, DataTable, Guard, StatusChip, Toolbar, useAudit, usePatches } from "./kit";
import { Glass } from "../glass";

/* ═════════ AD-10 Payments ═════════ */
type Order = AOrder & { resynced?: boolean };
const O_CHIP: Record<OrderStatus, ["mint" | "danger" | "muted" | "butter" | "violet", string]> = { paid: ["mint", "Paid"], failed: ["danger", "Failed"], expired: ["muted", "Expired"], created: ["butter", "Created"], refunded: ["violet", "Refunded"] };
const course = (o: AOrder) => getABatch(o.batchId)?.course.title ?? "";
const student = (o: AOrder) => getUser(o.userId)?.name ?? "";
const invoiceNo = (o: AOrder) => `INV-${o.id.slice(4)}`;

export function AdminPayments() {
  const params = useSearchParams();
  const toast = useToast();
  const { log } = useAudit();
  const { list, patch } = usePatches<Order>("admin-orders", orderSeed);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [status, setStatus] = useState(() => {
    const s = params.get("status");
    return s ? s[0].toUpperCase() + s.slice(1) : "Any status";
  });
  const [method, setMethod] = useState("Any method");
  const [range, setRange] = useState("Last 30 days");
  const [open, setOpen] = useState<Order | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const hours = { Today: 24, "Last 7 days": 168, "Last 30 days": 720, "All time": Infinity }[range] ?? Infinity;
  const rows = list
    .filter((o) => o.hoursAgo <= hours)
    .filter((o) => status === "Any status" || o.status === status.toLowerCase())
    .filter((o) => method === "Any method" || o.method === method)
    .filter((o) => !q || `${o.id} ${o.gatewayId} ${student(o)}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(!!b.mismatch) - Number(!!a.mismatch) || a.hoursAgo - b.hoursAgo);
  const mismatches = list.filter((o) => o.mismatch).length;

  const resync = (o: Order) => {
    setBusy(o.id);
    setTimeout(() => {
      setBusy(null);
      if (o.mismatch) {
        patch(o.id, { status: "paid", mismatch: false, resynced: true, gatewayId: o.gatewayId === "—" ? `pay_${o.id.slice(4).toLowerCase()}` : o.gatewayId });
        log({ action: "Resynced payment", target: o.id, before: o.status, after: "paid (gateway confirmed), enrollment created" });
        toast({ tone: "success", text: "Gateway says paid. Order fixed and student enrolled." });
      } else {
        patch(o.id, { resynced: true });
        toast({ tone: "success", text: "Gateway agrees. Nothing changed." });
      }
    }, 1200);
  };
  const retryHook = (o: Order) => {
    setBusy(o.id);
    setTimeout(() => {
      setBusy(null);
      patch(o.id, { webhookStuck: false });
      log({ action: "Retried webhook", target: o.id, after: "delivered" });
      toast({ tone: "success", text: "Webhook delivered" });
    }, 1000);
  };

  return (
    <Guard perm="payments">
      <PageHead
        title="Payments"
        note={mismatches ? <span className="font-bold text-danger">{mismatches} mismatched with the gateway</span> : "All orders match the gateway"}
        action={
          <Button variant="ghost" onClick={() => csv("payments.csv", ["Order", "Student", "Course", "Amount (INR)", "Method", "Gateway ID", "Status", "Hours ago"], rows.map((o) => [o.id, student(o), course(o), o.amountPaise / 100, o.method, o.gatewayId, o.status, o.hoursAgo]))}>
            Export CSV
          </Button>
        }
      />
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Order ID, gateway ID or student" label="Search payments" />
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <SelectField label="Date" options={["Today", "Last 7 days", "Last 30 days", "All time"]} value={range} onChange={(e) => setRange(e.target.value)} />
          <SelectField label="Status" options={["Any status", "Paid", "Failed", "Created", "Expired", "Refunded"]} value={status} onChange={(e) => setStatus(e.target.value)} />
          <SelectField label="Method" options={["Any method", "UPI", "Card", "Netbanking"]} value={method} onChange={(e) => setMethod(e.target.value)} />
        </div>
      </Toolbar>
      <DataTable
        caption="Payments"
        rows={rows}
        rowKey={(o) => o.id}
        cols={[
          {
            key: "id",
            label: "Order",
            cell: (o) => (
              <button onClick={() => setOpen(o)} className="min-h-11 text-left">
                <span className="block font-mono text-xs font-bold underline-offset-2 hover:underline">{o.id}</span>
                <span className="block text-sm font-semibold">{student(o)}</span>
              </button>
            ),
          },
          { key: "c", label: "Course", cell: (o) => <span className="line-clamp-2">{course(o)}</span>, hideMobile: true },
          { key: "a", label: "Amount", cell: (o) => <b>{rupees(o.amountPaise)}</b> },
          { key: "m", label: "Method", cell: (o) => o.method },
          { key: "g", label: "Gateway ID", cell: (o) => <span className="font-mono text-xs">{o.gatewayId}</span>, hideMobile: true },
          {
            key: "s",
            label: "Status",
            cell: (o) => (
              <span className="flex flex-wrap gap-1">
                <StatusChip s={o.status} map={O_CHIP} />
                {o.mismatch && <Chip tone="danger">Mismatch</Chip>}
                {o.webhookStuck && <Chip tone="butter">Webhook stuck</Chip>}
              </span>
            ),
          },
          { key: "w", label: "When", cell: (o) => ago(o.hoursAgo) },
          {
            key: "x",
            label: "Actions",
            className: "text-right",
            cell: (o) => (
              <span className="flex flex-wrap justify-end gap-1 text-sm font-bold">
                {(o.mismatch || o.status === "created") && (
                  <Button variant="dark" className="!min-h-11 !px-4 text-sm" loading={busy === o.id} onClick={() => resync(o)}>
                    Resync
                  </Button>
                )}
                {o.webhookStuck && (
                  <Button variant="ghost" className="!min-h-11 !px-4 text-sm" loading={busy === o.id} onClick={() => retryHook(o)}>
                    Retry webhook
                  </Button>
                )}
                {o.status === "paid" && (
                  <button onClick={() => download(`${invoiceNo(o)}.html`, invoiceHtml({ no: invoiceNo(o), orderId: o.id, name: student(o), course: course(o), amountPaise: o.amountPaise, method: o.method }), "text/html")} className="inline-flex min-h-11 items-center gap-1 rounded-pill px-3 hover:bg-ink/5">
                    <FileIcon width={14} height={14} /> Invoice
                  </button>
                )}
              </span>
            ),
          },
        ]}
      />
      <OrderDialog o={open} onClose={() => setOpen(null)} />
    </Guard>
  );
}

function OrderDialog({ o, onClose }: { o: Order | null; onClose: () => void }) {
  if (!o) return <Dialog open={false} onClose={onClose} title="">{null}</Dialog>;
  const b = getABatch(o.batchId);
  const q = quote(o.amountPaise);
  const steps = [
    ["Order created", true],
    ["Payment attempted", o.status !== "created" && o.status !== "expired"],
    ["Signature verified", o.status === "paid" || o.status === "refunded"],
    ["Webhook received", (o.status === "paid" || o.status === "refunded") && !o.webhookStuck],
    ["Enrolled", (o.status === "paid" || o.status === "refunded") && !o.mismatch],
  ] as const;
  return (
    <Dialog open onClose={onClose} title={`Order ${o.id}`}>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        {[
          ["Student", student(o)],
          ["Course", b?.course.title ?? ""],
          ["Batch", o.batchId],
          ["Method", o.method],
          ["Gateway ID", o.gatewayId],
          ["Coupon", o.coupon ?? "—"],
        ].map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="break-words font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <table className="mt-4 w-full text-sm">
        <tbody>
          <tr>
            <td className="py-1 text-muted">Taxable value</td>
            <td className="py-1 text-right">{rupees(q.taxable)}</td>
          </tr>
          <tr>
            <td className="py-1 text-muted">GST (18%)</td>
            <td className="py-1 text-right">{rupees(q.gst)}</td>
          </tr>
          <tr className="font-extrabold">
            <td className="py-1">Total</td>
            <td className="py-1 text-right">{rupees(o.amountPaise)}</td>
          </tr>
        </tbody>
      </table>
      <ol className="mt-4 space-y-2">
        {steps.map(([l, ok]) => (
          <li key={l} className="flex items-center gap-2.5 text-sm">
            <span className={`grid h-5 w-5 place-items-center rounded-full ${ok ? "bg-success text-white" : "bg-ink/10"}`} aria-hidden>
              {ok && <CheckIcon width={11} height={11} strokeWidth={3} />}
            </span>
            <span className={ok ? "" : "text-muted"}>
              {l}
              <span className="sr-only">{ok ? ": done" : ": not yet"}</span>
            </span>
          </li>
        ))}
      </ol>
      {o.mismatch && <p className="mt-4 rounded-2xl bg-danger/10 p-3 text-sm font-semibold text-danger">The gateway reports this as paid but our record does not. Resync to fix it.</p>}
    </Dialog>
  );
}

/* ═════════ AD-11 Refunds ═════════ */
type Refund = ARefund & { approvedAt?: number; notes?: string[] };
const PROCESS_MS = 8000; // gateway turnaround in the demo
const RF_TABS = ["Waiting", "Processing", "Done"] as const;

export function AdminRefunds() {
  const toast = useToast();
  const { log } = useAudit();
  const now = useNow(1000);
  const { list, patch } = usePatches<Refund>("admin-refunds", refundSeed);
  const [tab, setTab] = useState<(typeof RF_TABS)[number]>("Waiting");
  const [act, setAct] = useState<{ r: Refund; kind: "approve" | "reject" | "note" } | null>(null);
  const [mode, setMode] = useState<"Full" | "Partial">("Full");
  const [amount, setAmount] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const state = (r: Refund): ARefund["status"] => (r.status === "processing" && r.approvedAt && now && now - r.approvedAt > PROCESS_MS ? "refunded" : r.status);
  const shown = list.filter((r) => (tab === "Waiting" ? state(r) === "waiting" : tab === "Processing" ? state(r) === "processing" : ["refunded", "rejected"].includes(state(r))));
  const counts = { Waiting: list.filter((r) => state(r) === "waiting").length, Processing: list.filter((r) => state(r) === "processing").length, Done: list.filter((r) => ["refunded", "rejected"].includes(state(r))).length };
  const orderOf = (r: Refund) => orderSeed.find((o) => o.id === r.orderId)!;

  return (
    <Guard perm="refunds">
      <PageHead title="Refunds" note={`Policy: within 7 days of start and under 3 classes attended`} />
      <PillTabs tabs={RF_TABS} value={tab} onChange={setTab} counts={counts} label="Refund status" className="mb-4" />
      {shown.length ? (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <AnimatePresence initial={false}>
            {shown.map((r) => {
              const o = orderOf(r);
              const rule = refundRule(r);
              const s = state(r);
              return (
                <motion.li key={r.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} className="wob relative rounded-card p-5">
                  <Glass most={32} />
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-extrabold">{student(o)}</p>
                      <p className="text-sm text-muted">
                        {course(o)} · <span className="font-mono text-xs">{o.id}</span>
                      </p>
                    </div>
                    <p className="text-2xl font-extrabold">{rupees(r.amountPaise ?? o.amountPaise)}</p>
                  </div>
                  <p className="mt-3 rounded-2xl bg-app p-3 text-sm">“{r.reason}”</p>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                    <div className="rounded-2xl bg-white p-2">
                      <dt className="text-[11px] text-muted">Classes</dt>
                      <dd className="font-extrabold">
                        {r.classesAttended} of {r.classesHeld}
                      </dd>
                    </div>
                    <div className="rounded-2xl bg-white p-2">
                      <dt className="text-[11px] text-muted">Since start</dt>
                      <dd className="font-extrabold">{r.daysSince} days</dd>
                    </div>
                    <div className="rounded-2xl bg-white p-2">
                      <dt className="text-[11px] text-muted">Asked</dt>
                      <dd className="font-extrabold">{ago(r.hoursAgo)}</dd>
                    </div>
                  </dl>
                  <p className={`mt-3 flex items-center gap-2 text-sm font-semibold`}>
                    <span className={`grid h-5 w-5 place-items-center rounded-full text-white ${rule.ok ? "bg-success" : "bg-warning"}`} aria-hidden>
                      {rule.ok ? <CheckIcon width={11} height={11} strokeWidth={3} /> : "!"}
                    </span>
                    <span>{rule.text}</span>
                  </p>
                  {(r.notes ?? []).map((n, i) => (
                    <p key={i} className="mt-2 rounded-2xl bg-butter/30 p-2.5 text-sm">
                      {n}
                    </p>
                  ))}
                  {r.note && <p className="mt-2 rounded-2xl bg-violet-soft p-2.5 text-sm">Sent to student: {r.note}</p>}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {s === "waiting" && (
                      <>
                        <Button onClick={() => (setMode("Full"), setAmount(""), setErr(""), setAct({ r, kind: "approve" }))}>Approve</Button>
                        <Button variant="ghost" onClick={() => setAct({ r, kind: "reject" })}>
                          Reject
                        </Button>
                      </>
                    )}
                    {s === "processing" && (
                      <span className="flex items-center gap-2 text-sm font-bold text-violet-deep">
                        <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} className="h-4 w-4 rounded-full border-2 border-violet-deep border-t-transparent" aria-hidden />
                        With the gateway
                      </span>
                    )}
                    {s === "refunded" && <Chip tone="mint">Refunded · reaches the student in 5 to 7 working days</Chip>}
                    {s === "rejected" && <Chip tone="danger">Rejected</Chip>}
                    <Button variant="ghost" onClick={() => (setNote(""), setAct({ r, kind: "note" }))}>
                      Add note
                    </Button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      ) : (
        <EmptyState title="Nothing here" body={tab === "Waiting" ? "No refund requests are waiting. Nice." : "No refunds in this state."} />
      )}

      <Confirm
        open={act?.kind === "approve"}
        onClose={() => setAct(null)}
        title="Approve refund"
        confirmLabel="Approve and send"
        password
        onConfirm={() => {
          if (!act) return;
          const paid = orderOf(act.r).amountPaise;
          const amt = mode === "Full" ? paid : Math.round(Number(amount) * 100);
          if (!(amt > 0 && amt <= paid)) return (setErr(`Between ₹1 and ${rupees(paid)}`), false);
          patch(act.r.id, { status: "processing", amountPaise: amt, approvedAt: Date.now() });
          log({ action: `Approved refund (${mode.toLowerCase()})`, target: `${act.r.id} · ${student(orderOf(act.r))}`, before: "waiting", after: rupees(amt) });
          toast({ tone: "success", text: `${rupees(amt)} sent to the gateway` });
          setTab("Processing");
        }}
      >
        {act && !refundRule(act.r).ok && <p className="mt-2 rounded-2xl bg-butter/40 p-3 text-sm">Outside policy: {refundRule(act.r).text}. You can still approve as an exception.</p>}
        <div className="mt-3 space-y-3">
          <Segmented label="Refund amount" options={["Full", "Partial"] as const} value={mode} onChange={setMode} />
          {mode === "Partial" && <Field label="Amount in ₹" type="number" min={1} value={amount} onChange={(e) => (setAmount(e.target.value), setErr(""))} error={err} hint={act ? `Paid ${rupees(orderOf(act.r).amountPaise)}` : undefined} />}
        </div>
      </Confirm>
      <Confirm
        open={act?.kind === "reject"}
        onClose={() => setAct(null)}
        title="Reject refund"
        confirmLabel="Reject"
        danger
        reason="Message to the student"
        onConfirm={(why) => {
          if (!act) return;
          patch(act.r.id, { status: "rejected", note: why });
          log({ action: "Rejected refund", target: `${act.r.id} · ${student(orderOf(act.r))}`, before: "waiting", after: `rejected (${why})` });
          toast({ tone: "success", text: "Student told by email" });
        }}
      />
      <Dialog open={act?.kind === "note"} onClose={() => setAct(null)} title="Internal note">
        <TextArea label="Note (staff only)" rows={3} autoFocus value={note} onChange={(e) => setNote(e.target.value)} />
        <Button className="mt-4 w-full" disabled={note.trim().length < 3} onClick={() => act && (patch(act.r.id, { notes: [...(act.r.notes ?? []), note.trim()] }), setAct(null))}>
          Save note
        </Button>
      </Dialog>
    </Guard>
  );
}

/* ═════════ AD-12 Coupons ═════════ */
type CouponRow = Coupon & { id: string; deleted?: boolean };
const CP_CHIP = { active: ["mint", "Active"], paused: ["muted", "Paused"], ended: ["muted", "Ended"], scheduled: ["violet", "Scheduled"] } as const;
const dayInput = (now: number, d: number) => new Date(now + d * 86_400_000).toISOString().slice(0, 10);

export function AdminCoupons() {
  const toast = useToast();
  const { log } = useAudit();
  const now = useNow(60_000);
  const { list, patch, add } = usePatches<CouponRow>("admin-coupons", couponSeed.map((c) => ({ ...c, id: c.code })));
  const [builder, setBuilder] = useState<CouponRow | null>(null);
  const [usage, setUsage] = useState<CouponRow | null>(null);
  const [del, setDel] = useState<CouponRow | null>(null);
  const live = list.filter((c) => !c.deleted);
  const blank: CouponRow = { id: "", code: "", type: "percent", value: 10, maxUses: 100, perStudent: 1, minPaise: 0, fromDay: 0, toDay: 30, courses: [], firstTime: false, uses: 0, status: "active" };

  return (
    <Guard perm="coupons">
      <PageHead
        title="Coupons"
        note={`${live.filter((c) => couponState(c) === "active").length} active`}
        action={
          <Button onClick={() => setBuilder(blank)}>
            <PlusIcon width={16} height={16} /> New coupon
          </Button>
        }
      />
      <DataTable
        caption="Coupons"
        rows={live}
        rowKey={(c) => c.id}
        cols={[
          { key: "c", label: "Code", cell: (c) => <span className="rounded-lg bg-ink px-2 py-1 font-mono text-sm font-bold text-white">{c.code}</span> },
          { key: "v", label: "Value", cell: (c) => <b>{c.type === "percent" ? `${c.value}% off` : `${rupees(c.value)} off`}</b> },
          {
            key: "u",
            label: "Used",
            cell: (c) => (
              <button onClick={() => setUsage(c)} className="block min-h-11 w-32 text-left" aria-label={`${c.uses} of ${c.maxUses} used. View usage`}>
                <span className="text-sm font-bold underline decoration-dotted underline-offset-4">
                  {c.uses} / {c.maxUses}
                </span>
                <Bar value={c.uses / c.maxUses} className="mt-1" />
              </button>
            ),
          },
          { key: "d", label: "Valid", cell: (c) => (now ? `${new Date(now + c.fromDay * 86_400_000).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} to ${new Date(now + c.toDay * 86_400_000).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : "") },
          { key: "s", label: "Status", cell: (c) => <StatusChip s={couponState(c)} map={CP_CHIP} /> },
          {
            key: "a",
            label: "Actions",
            className: "text-right",
            cell: (c) => (
              <span className="flex flex-wrap justify-end gap-1 text-sm font-bold">
                <button
                  onClick={() => {
                    const next = c.status === "paused" ? "active" : "paused";
                    patch(c.id, { status: next });
                    log({ action: next === "paused" ? "Paused coupon" : "Resumed coupon", target: c.code, before: c.status, after: next });
                  }}
                  className="min-h-11 rounded-pill px-3 hover:bg-ink/5"
                >
                  {c.status === "paused" ? "Resume" : "Pause"}
                </button>
                <button onClick={() => setBuilder({ ...c, id: "", code: `${c.code}2`.slice(0, 16), uses: 0, status: "active" })} className="min-h-11 rounded-pill px-3 hover:bg-ink/5">
                  Duplicate
                </button>
                <button onClick={() => setDel(c)} className="min-h-11 rounded-pill px-3 text-danger hover:bg-ink/5">
                  Delete
                </button>
              </span>
            ),
          },
        ]}
      />
      {builder && now > 0 && (
        <CouponBuilder
          start={builder}
          now={now}
          taken={(code) => live.some((c) => c.code === code)}
          onClose={() => setBuilder(null)}
          onSave={(c) => {
            add(c);
            log({ action: "Created coupon", target: c.code, after: `${c.type === "percent" ? `${c.value}%` : rupees(c.value)}, max ${c.maxUses}` });
            toast({ tone: "success", text: `${c.code} is ready` });
            setBuilder(null);
          }}
        />
      )}
      <Dialog open={!!usage} onClose={() => setUsage(null)} title={`${usage?.code} usage`}>
        {usage && (
          <>
            <p className="text-sm text-muted">
              {usage.uses} uses · {rupees(orderSeed.filter((o) => o.coupon === usage.code && o.status === "paid").reduce((s, o) => s + o.amountPaise, 0))} in paid orders below
            </p>
            <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto">
              {orderSeed.filter((o) => o.coupon === usage.code).map((o) => (
                <li key={o.id} className="flex justify-between gap-2 rounded-2xl bg-white p-3 text-sm">
                  <span className="min-w-0">
                    <b className="block truncate">{student(o)}</b>
                    <span className="text-xs text-muted">{course(o)}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <b className="block">{rupees(o.amountPaise)}</b>
                    <span className="text-xs text-muted">{ago(o.hoursAgo)}</span>
                  </span>
                </li>
              ))}
            </ul>
            {!orderSeed.some((o) => o.coupon === usage.code) && <p className="mt-3 text-sm text-muted">No recent orders in this view.</p>}
          </>
        )}
      </Dialog>
      <Confirm
        open={!!del}
        onClose={() => setDel(null)}
        title={`Delete ${del?.code}?`}
        body={del?.uses ? "It has been used before. Past orders keep their discount. To stop new use but keep the record, pause it instead." : "It has never been used."}
        confirmLabel="Delete coupon"
        danger
        onConfirm={() => {
          if (!del) return;
          patch(del.id, { deleted: true });
          log({ action: "Deleted coupon", target: del.code });
          toast({ tone: "success", text: "Deleted", action: { label: "Undo", run: () => patch(del.id, { deleted: false }) } });
        }}
      />
    </Guard>
  );
}

function CouponBuilder({ start, now, taken, onClose, onSave }: { start: CouponRow; now: number; taken: (code: string) => boolean; onClose: () => void; onSave: (c: CouponRow) => void }) {
  const [v, setV] = useState({
    code: start.code,
    type: start.type,
    value: String(start.type === "fixed" ? start.value / 100 : start.value),
    maxUses: String(start.maxUses),
    perStudent: String(start.perStudent),
    min: String(start.minPaise / 100),
    from: dayInput(now, Math.max(0, start.fromDay)),
    to: dayInput(now, Math.max(1, start.toDay)),
    courses: start.courses,
    firstTime: start.firstTime,
  });
  const [err, setErr] = useState<Record<string, string>>({});
  const set = (k: keyof typeof v, val: (typeof v)[keyof typeof v]) => (setV({ ...v, [k]: val }), setErr((e) => ({ ...e, [k]: "" })));
  const save = () => {
    const e: Record<string, string> = {};
    const code = v.code.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,16}$/.test(code)) e.code = "4 to 16 letters or numbers";
    else if (taken(code)) e.code = "This code already exists";
    const val = Number(v.value);
    if (v.type === "percent" ? !(val >= 1 && val <= 90) : !(val >= 50 && val <= 20_000)) e.value = v.type === "percent" ? "1 to 90%" : "₹50 to ₹20,000";
    if (!(Number(v.maxUses) >= 1)) e.maxUses = "At least 1";
    if (!(Number(v.perStudent) >= 1)) e.perStudent = "At least 1";
    if (!(Number(v.min) >= 0)) e.min = "0 or more";
    if (!v.from || !v.to || v.to <= v.from) e.to = "End must be after start";
    setErr(e);
    if (Object.keys(e).length) return;
    const day = (iso: string) => Math.round((new Date(iso).getTime() - new Date(dayInput(now, 0)).getTime()) / 86_400_000);
    onSave({ id: code, code, type: v.type, value: v.type === "fixed" ? val * 100 : val, maxUses: Number(v.maxUses), perStudent: Number(v.perStudent), minPaise: Number(v.min) * 100, fromDay: day(v.from), toDay: day(v.to), courses: v.courses, firstTime: v.firstTime, uses: 0, status: "active" });
  };
  const sample = 499_900;
  const off = v.type === "percent" ? Math.round((sample * Number(v.value || 0)) / 100) : Number(v.value || 0) * 100;
  return (
    <Dialog open onClose={onClose} title={start.code ? "Duplicate coupon" : "New coupon"} wide>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Code" autoFocus className="sm:col-span-2" value={v.code} onChange={(e) => set("code", e.target.value.toUpperCase())} error={err.code} />
        <div>
          <p className="mb-1.5 text-sm font-semibold">Type</p>
          <Segmented label="Discount type" options={["percent", "fixed"] as const} value={v.type} onChange={(t) => set("type", t)} />
        </div>
        <Field label={v.type === "percent" ? "Percent off" : "Amount off (₹)"} type="number" value={v.value} onChange={(e) => set("value", e.target.value)} error={err.value} />
        <Field label="Max uses in total" type="number" value={v.maxUses} onChange={(e) => set("maxUses", e.target.value)} error={err.maxUses} />
        <Field label="Uses per student" type="number" value={v.perStudent} onChange={(e) => set("perStudent", e.target.value)} error={err.perStudent} />
        <Field label="Minimum order (₹)" type="number" value={v.min} onChange={(e) => set("min", e.target.value)} error={err.min} />
        <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-2 sm:mt-7">
          <span className="text-sm font-semibold">First-time students only</span>
          <Toggle on={v.firstTime} label="First-time students only" onChange={() => set("firstTime", !v.firstTime)} />
        </div>
        <Field label="Valid from" type="date" value={v.from} onChange={(e) => set("from", e.target.value)} />
        <Field label="Valid until" type="date" min={v.from} value={v.to} onChange={(e) => set("to", e.target.value)} error={err.to} />
      </div>
      <fieldset className="mt-4">
        <legend className="mb-2 text-sm font-semibold">Applies to {v.courses.length ? `${v.courses.length} courses` : "every course"}</legend>
        <div className="grid max-h-40 grid-cols-1 gap-1 overflow-y-auto rounded-2xl bg-white p-3 sm:grid-cols-2">
          {COURSES_FOR_COUPONS.map((c) => (
            <Checkbox key={c.slug} label={c.title} checked={v.courses.includes(c.slug)} onChange={(on) => set("courses", on ? [...v.courses, c.slug] : v.courses.filter((x) => x !== c.slug))} />
          ))}
        </div>
      </fieldset>
      <p className="mt-4 rounded-2xl bg-violet-soft p-3 text-sm">
        On a {rupees(sample)} course: <b>{rupees(Math.max(0, sample - off))}</b> after {rupees(Math.min(off, sample))} off
      </p>
      <Button className="mt-4 w-full" onClick={save}>
        Create coupon
      </Button>
    </Dialog>
  );
}

/* ═════════ AD-13 Payouts ═════════ */
const ST_CHIP = { draft: ["muted", "Draft"], approved: ["violet", "Approved"], paid: ["mint", "Paid"] } as const;
const NEXT_PERIOD = "16 to 31 Dec 2026";
const UTR = /^[A-Z0-9 ]{10,22}$/i;

export function AdminPayouts() {
  const toast = useToast();
  const { log } = useAudit();
  const { list, patch, add } = usePatches<Statement>("admin-statements", statementSeed);
  const periods = [...new Set(list.map((s) => s.period))];
  const [period, setPeriod] = useState(periods[0]);
  const [act, setAct] = useState<{ s: Statement; kind: "approve" | "paid" } | null>(null);
  const [ref, setRef] = useState("");
  const [err, setErr] = useState("");
  const [gen, setGen] = useState(false);
  const rows = list.filter((s) => s.period === period);
  const tutorName = (slug: string) => adminTutors.find((t) => t.slug === slug)?.name ?? slug;
  const totals = rows.reduce((t, s) => ({ gross: t.gross + s.gross, net: t.net + s.net, commission: t.commission + s.commission }), { gross: 0, net: 0, commission: 0 });

  return (
    <Guard perm="payouts">
      <PageHead
        title="Payouts"
        note="Paid statements are locked"
        action={
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => csv(`payouts-${period}.csv`, ["Statement", "Tutor", "Period", "Gross", "Refunds", "Fees", "Commission", "Net", "Status", "Reference"], rows.map((s) => [s.id, tutorName(s.tutor), s.period, s.gross / 100, s.refunds / 100, s.fees / 100, s.commission / 100, s.net / 100, s.status, s.ref ?? ""]))}>
              Export
            </Button>
            <Button onClick={() => setGen(true)} disabled={periods.includes(NEXT_PERIOD)}>
              Generate statements
            </Button>
          </div>
        }
      />
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,280px)_1fr] sm:items-end">
        <SelectField label="Period" options={periods} value={period} onChange={(e) => setPeriod(e.target.value)} />
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            ["Gross", totals.gross],
            ["Platform", totals.commission],
            ["To tutors", totals.net],
          ].map(([l, v]) => (
            <div key={l as string} className="rounded-2xl bg-white/85 p-2">
              <p className="text-[11px] text-muted">{l}</p>
              <p className="text-sm font-extrabold sm:text-base">{rupees(v as number)}</p>
            </div>
          ))}
        </div>
      </div>
      <DataTable
        caption={`Payout statements, ${period}`}
        rows={rows}
        rowKey={(s) => s.id}
        cols={[
          {
            key: "t",
            label: "Tutor",
            cell: (s) => (
              <span>
                <b className="block">{tutorName(s.tutor)}</b>
                <span className="font-mono text-xs text-muted">{s.id}</span>
              </span>
            ),
          },
          { key: "g", label: "Gross", cell: (s) => rupees(s.gross) },
          { key: "r", label: "Refunds", cell: (s) => `− ${rupees(s.refunds)}`, hideMobile: true },
          { key: "f", label: "Fees", cell: (s) => `− ${rupees(s.fees)}`, hideMobile: true },
          { key: "c", label: "Commission", cell: (s) => `− ${rupees(s.commission)}` },
          { key: "n", label: "Net", cell: (s) => <b>{rupees(s.net)}</b> },
          {
            key: "s",
            label: "Status",
            cell: (s) => (
              <span className="flex flex-col items-start gap-1">
                <StatusChip s={s.status} map={ST_CHIP} />
                {s.ref && <span className="font-mono text-[11px] text-muted">{s.ref}</span>}
              </span>
            ),
          },
          {
            key: "a",
            label: "Actions",
            className: "text-right",
            cell: (s) =>
              s.status === "paid" ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-muted">
                  <LockIcon width={13} height={13} /> Locked
                </span>
              ) : s.status === "draft" ? (
                <Button variant="ghost" className="!min-h-11 !px-4 text-sm" onClick={() => setAct({ s, kind: "approve" })}>
                  Approve
                </Button>
              ) : (
                <Button variant="dark" className="!min-h-11 !px-4 text-sm" onClick={() => (setRef(""), setErr(""), setAct({ s, kind: "paid" }))}>
                  Mark paid
                </Button>
              ),
          },
        ]}
      />
      <Panel className="mt-4 text-sm text-muted">Net = gross − refunds − payment fees (2%) − platform commission. Statements are generated on the 1st and 16th; money goes out on the 5th and 20th.</Panel>

      <Confirm
        open={act?.kind === "approve"}
        onClose={() => setAct(null)}
        title="Approve statement?"
        body={`${tutorName(act?.s.tutor ?? "")} sees it as final and it moves to the payment run.`}
        confirmLabel="Approve"
        onConfirm={() => {
          if (!act) return;
          patch(act.s.id, { status: "approved" });
          log({ action: "Approved payout statement", target: act.s.id, before: "draft", after: `approved, ${rupees(act.s.net)}` });
        }}
      />
      <Confirm
        open={act?.kind === "paid"}
        onClose={() => setAct(null)}
        title="Mark as paid"
        body={`${rupees(act?.s.net ?? 0)} to ${tutorName(act?.s.tutor ?? "")}. The statement is locked after this.`}
        confirmLabel="Mark paid and lock"
        password
        onConfirm={() => {
          if (!act) return;
          if (!UTR.test(ref.trim())) return (setErr("Enter the bank reference (UTR), 10 to 22 letters or numbers"), false);
          const r = `UTR ${ref.trim().toUpperCase()}`;
          patch(act.s.id, { status: "paid", ref: r });
          log({ action: "Marked payout paid", target: act.s.id, before: "approved", after: `paid (${r})` });
          toast({ tone: "success", text: "Marked paid. The tutor gets a receipt." });
        }}
      >
        <Field label="Bank reference (UTR)" className="mt-3" autoComplete="off" value={ref} onChange={(e) => (setRef(e.target.value), setErr(""))} error={err} />
      </Confirm>
      <Confirm
        open={gen}
        onClose={() => setGen(false)}
        title={`Generate statements for ${NEXT_PERIOD}?`}
        body={`Creates a draft for each of ${adminTutors.length} tutors from paid orders and refunds in that period.`}
        confirmLabel="Generate"
        onConfirm={() => {
          adminTutors.forEach((t, i) => add(makeStatement(t, NEXT_PERIOD, 0.7 + i * 0.03, "draft")));
          log({ action: "Generated payout statements", target: NEXT_PERIOD, after: `${adminTutors.length} drafts` });
          setPeriod(NEXT_PERIOD);
          toast({ tone: "success", text: "Drafts ready to check" });
        }}
      />
    </Guard>
  );
}
