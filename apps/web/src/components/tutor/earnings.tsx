"use client";

/* T-14 Earnings. Read only: the numbers come from the payments ledger, never from the client. */

import { motion } from "motion/react";
import { useState } from "react";
import { download } from "@/lib/checkout";
import { batchCourse, batchEarnings, COMMISSION, GATEWAY_FEE, monthlyNet, payouts, REFUNDS_BY_BATCH, tutorBatches } from "@/lib/tutor";
import { useNow } from "@/lib/use-now";
import { ChartIcon, ChatIcon, ClockIcon, FileIcon } from "../icons";
import { Button, Dialog, SelectField, TextArea, useToast } from "../kit";
import { Counter } from "../motion";
import { Chip, PageHead, Panel } from "../student/kit";
import { money } from "./kit";

const rows = tutorBatches.filter((b) => b.seatsFilled > 0).map((b) => ({ b, course: batchCourse(b)?.title ?? "", ...batchEarnings(b, REFUNDS_BY_BATCH[b.id] ?? 0) }));
const totals = rows.reduce((t, r) => ({ students: t.students + r.students, sales: t.sales + r.sales, commission: t.commission + r.commission, fees: t.fees + r.fees, refunds: t.refunds + r.refunds, net: t.net + r.net }), { students: 0, sales: 0, commission: 0, fees: 0, refunds: 0, net: 0 });
const COLS = [
  ["students", "Students"],
  ["sales", "Sales"],
  ["commission", `Platform (${COMMISSION * 100}%)`],
  ["fees", `Gateway (${GATEWAY_FEE * 100}%)`],
  ["refunds", "Refunds"],
  ["net", "Your net"],
] as const;
const cell = (k: (typeof COLS)[number][0], v: number) => (k === "students" ? String(v) : (k === "commission" || k === "fees" || k === "refunds") && v ? `− ${money(v)}` : money(v));

function statementCsv() {
  const head = "Batch,Course,Students,Sales (INR),Platform (INR),Gateway (INR),Refunds (INR),Net (INR)";
  const body = rows.map((r) => [r.b.name, r.course, r.students, r.sales / 100, r.commission / 100, r.fees / 100, r.refunds / 100, r.net / 100].map((x) => `"${x}"`).join(","));
  const pay = payouts.map((p) => [p.id, p.period, p.amountPaise / 100, p.status, p.date, p.ref].map((x) => `"${x}"`).join(","));
  download("earnings-statement.csv", [head, ...body, "", "Payout,Period,Amount (INR),Status,Date,Reference", ...pay].join("\n"), "text/csv");
}

/* A printable statement. The browser's print dialog saves it as PDF. */
function statementPdf() {
  const w = window.open("", "_blank");
  if (!w) return false;
  const tr = (c: (string | number)[]) => `<tr>${c.map((x) => `<td>${x}</td>`).join("")}</tr>`;
  w.document.write(`<!doctype html><title>Earnings statement</title><style>body{font:14px system-ui;margin:40px;color:#222}table{border-collapse:collapse;width:100%;margin:16px 0}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:left}</style>
<h1>Earnings statement</h1><h2>By batch</h2><table><tr><th>Batch</th>${COLS.map(([, l]) => `<th>${l}</th>`).join("")}</tr>${rows.map((r) => tr([r.b.name, ...COLS.map(([k]) => cell(k, r[k]))])).join("")}${tr(["<b>Total</b>", ...COLS.map(([k]) => `<b>${cell(k, totals[k])}</b>`)])}</table>
<h2>Payouts</h2><table><tr><th>Payout</th><th>Period</th><th>Amount</th><th>Status</th><th>Date</th><th>Reference</th></tr>${payouts.map((p) => tr([p.id, p.period, money(p.amountPaise), p.status, p.date, p.ref || "—"])).join("")}</table><script>print()</script>`);
  w.document.close();
  return true;
}

export function TutorEarnings() {
  const toast = useToast();
  const now = useNow(60_000);
  const [ask, setAsk] = useState(false);
  const month = monthlyNet[monthlyNet.length - 1];
  const prev = monthlyNet[monthlyNet.length - 2];
  const max = Math.max(...monthlyNet);
  const pending = payouts.filter((p) => p.status === "pending");
  const months = monthlyNet.map((_, i) => (now ? new Date(new Date(now).getFullYear(), new Date(now).getMonth() - (monthlyNet.length - 1 - i), 1).toLocaleString("en-GB", { month: "short" }) : ""));

  return (
    <>
      <PageHead
        title="Earnings"
        note="Read only. Figures update after each payment clears."
        action={
          <div className="flex gap-2">
            <Button variant="ghost" onClick={statementCsv}>
              <FileIcon width={15} height={15} /> CSV
            </Button>
            <Button variant="ghost" onClick={() => statementPdf() || toast({ tone: "error", text: "Allow pop-ups to print the statement" })}>
              <FileIcon width={15} height={15} /> PDF
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="relative isolate overflow-hidden rounded-card border-[1.5px] border-brand-deep bg-brand p-6 lg:col-span-7" aria-labelledby="month-h">
          <p id="month-h" className="flex items-center gap-2 text-sm font-bold">
            <ChartIcon width={16} height={16} /> Earned this month
          </p>
          <p className="mt-2 text-5xl font-extrabold tracking-tight">
            ₹<Counter value={Math.round(month / 100)} grouped />
          </p>
          <p className="mt-1 text-sm font-semibold text-ink/70">↑ {Math.round(((month - prev) / prev) * 100)}% on last month</p>
          <div className="mt-6 grid h-32 grid-cols-7 items-end gap-2">
            {monthlyNet.map((v, i) => (
              <div key={i} className="flex h-full flex-col items-center justify-end gap-1.5">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${(v / max) * 100}%` }}
                  transition={{ delay: 0.1 + i * 0.06, type: "spring", stiffness: 120, damping: 18 }}
                  className={`w-full rounded-t-xl rounded-b-md ${i === monthlyNet.length - 1 ? "bg-ink" : "bg-white/55"}`}
                  title={money(v)}
                />
                <span className="h-4 text-[11px] font-bold text-ink/70">{months[i]}</span>
              </div>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-2 gap-4 lg:col-span-5 lg:grid-cols-1">
          <section className="rounded-card bg-ink p-5 text-white">
            <p className="text-sm text-white/60">All time, net</p>
            <p className="mt-1 text-2xl font-extrabold sm:text-3xl">
              ₹<Counter value={Math.round(totals.net / 100)} grouped />
            </p>
            <p className="mt-1 text-xs text-white/60">{totals.students} students across {rows.length} batches</p>
          </section>
          <section className="rounded-card border-[1.5px] border-violet-deep bg-violet-soft p-5">
            <p className="flex items-center gap-1.5 text-sm font-bold text-violet-deep">
              <ClockIcon width={14} height={14} /> Payout schedule
            </p>
            <p className="mt-1 text-lg font-extrabold leading-snug">5th and 20th of each month</p>
            <p className="mt-1 text-xs text-muted">Sent to your verified bank or UPI. Takes 1 to 2 working days to show.</p>
          </section>
        </div>

        <Panel className="lg:col-span-12" aria-labelledby="batch-h">
          <h2 id="batch-h" className="text-lg font-extrabold">
            By batch
          </h2>
          <div className="mt-3 hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th scope="col" className="py-2 pr-4">
                    Batch
                  </th>
                  {COLS.map(([k, l]) => (
                    <th key={k} scope="col" className="px-3 py-2 text-right">
                      {l}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.b.id}>
                    <td className="py-3 pr-4">
                      <b className="block">{r.b.name}</b>
                      <span className="text-xs text-muted">{r.course}</span>
                    </td>
                    {COLS.map(([k]) => (
                      <td key={k} className={`whitespace-nowrap px-3 py-3 text-right tabular-nums ${k === "net" ? "font-extrabold" : k === "students" || k === "sales" ? "" : "text-muted"}`}>
                        {cell(k, r[k])}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="bg-app/70">
                  <th scope="row" className="py-3 pr-4 font-extrabold">
                    Total
                  </th>
                  {COLS.map(([k]) => (
                    <td key={k} className="whitespace-nowrap px-3 py-3 text-right font-extrabold tabular-nums">
                      {cell(k, totals[k])}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <ul className="mt-3 space-y-2 md:hidden">
            {rows.map((r) => (
              <li key={r.b.id} className="rounded-2xl bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="min-w-0">
                    <b className="block truncate">{r.b.name}</b>
                    <span className="text-xs text-muted">{r.students} students</span>
                  </span>
                  <b className="text-lg">{money(r.net)}</b>
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                  {COLS.slice(1, 5).map(([k, l]) => (
                    <div key={k} className="flex justify-between gap-2">
                      <dt className="text-muted">{l}</dt>
                      <dd className="font-semibold tabular-nums">{cell(k, r[k])}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="lg:col-span-12" aria-labelledby="pay-h">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="pay-h" className="text-lg font-extrabold">
              Payouts
            </h2>
            <Button variant="ghost" onClick={() => setAsk(true)}>
              <ChatIcon width={15} height={15} /> Ask about a payout
            </Button>
          </div>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[...pending, ...payouts.filter((p) => p.status === "paid")].map((p, i) => (
              <motion.li key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className={`rounded-2xl p-4 ${p.status === "pending" ? "border-[1.5px] border-butter bg-butter/25" : "bg-white"}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{p.period}</span>
                  <Chip tone={p.status === "pending" ? "brand" : "mint"}>{p.status === "pending" ? "Pending" : "Paid"}</Chip>
                </div>
                <p className="mt-1 text-2xl font-extrabold">{money(p.amountPaise)}</p>
                <p className="mt-1 text-xs text-muted">
                  {p.date} · {p.id}
                  {p.ref && (
                    <>
                      <br />
                      <span className="font-mono">{p.ref}</span>
                    </>
                  )}
                </p>
              </motion.li>
            ))}
          </ul>
        </Panel>
      </div>

      <PayoutQuestion open={ask} onClose={() => setAsk(false)} />
    </>
  );
}

function PayoutQuestion({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [which, setWhich] = useState(payouts[0].id);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  return (
    <Dialog open={open} onClose={onClose} title="Ask about a payout">
      <SelectField label="Payout" options={payouts.map((p) => p.id)} value={which} onChange={(e) => setWhich(e.target.value)} />
      <TextArea label="What looks wrong?" rows={4} className="mt-3" value={msg} onChange={(e) => (setMsg(e.target.value), setErr(""))} error={err} autoFocus />
      <Button
        className="mt-4 w-full"
        onClick={() => {
          if (msg.trim().length < 10) return setErr("Tell us a little more (10 characters or more)");
          setMsg("");
          onClose();
          toast({ tone: "success", text: `Sent. The payments team replies within 2 working days about ${which}.` });
        }}
      >
        Send to payments team
      </Button>
    </Dialog>
  );
}
