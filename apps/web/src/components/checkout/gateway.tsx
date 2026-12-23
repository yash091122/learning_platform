"use client";

/* Test-mode stand-in for the payment gateway's own checkout.
   In production "Pay" opens the provider's hosted checkout (Razorpay or Cashfree) with the
   server-created order id; card and UPI details never touch our servers. */

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { submitPayment, TEST_VALUES, type Order } from "@/lib/checkout";
import { rupees } from "@/lib/site";
import { BoltIcon, GlobeIcon, LockIcon, PhoneIcon, SparkIcon } from "../icons";
import { Button, Dialog, Field, SelectField } from "../kit";

const METHODS = [
  { id: "upi", label: "UPI", note: "Any UPI app", Icon: BoltIcon },
  { id: "card", label: "Card", note: "Debit or credit", Icon: LockIcon },
  { id: "netbanking", label: "Netbanking", note: "All major banks", Icon: GlobeIcon },
  { id: "wallet", label: "Wallet", note: "Mobile wallets", Icon: PhoneIcon },
  { id: "emi", label: "EMI", note: "3, 6 or 9 months", Icon: SparkIcon },
] as const;
type Method = (typeof METHODS)[number]["id"];

export function Gateway({ open, order, total, onClose }: { open: boolean; order: Order; total: number; onClose: () => void }) {
  const router = useRouter();
  const [method, setMethod] = useState<Method>("upi");
  const [detail, setDetail] = useState<Record<Method, string>>({ upi: "", card: "", netbanking: "", wallet: "", emi: "" });
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const pay = async () => {
    const value = detail[method].trim();
    if (method === "upi" && !/^[\w.-]{2,}@[a-z]{2,}$/i.test(value)) return setError("Enter a UPI ID like name@bank");
    if (method === "card" && value.replace(/\s/g, "").length < 12) return setError("Enter the card number");
    if ((method === "netbanking" || method === "wallet" || method === "emi") && !value) return setError("Pick one to continue");
    setError(undefined);
    setBusy(true); // stays disabled: one tap = one payment attempt
    await new Promise((r) => setTimeout(r, 900));
    const next = submitPayment(order, METHODS.find((m) => m.id === method)!.label, value);
    router.push(`/checkout/status?order=${next.id}`);
  };

  const set = (v: string) => setDetail({ ...detail, [method]: v });

  return (
    <Dialog open={open} onClose={busy ? () => {} : onClose} title={`Pay ${rupees(total)}`}>
      <p className="-mt-2 mb-4 inline-flex items-center gap-1.5 rounded-pill bg-butter/60 px-3 py-1 text-xs font-bold">Test mode · no real money moves</p>

      <div role="radiogroup" aria-label="Payment method" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {METHODS.map(({ id, label, note, Icon }) => {
          const on = method === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => {
                setMethod(id);
                setError(undefined);
              }}
              className={`relative flex min-h-[72px] flex-col items-start justify-center rounded-[20px] border-[1.5px] p-3 text-left transition-colors ${on ? "border-ink text-white" : "border-line bg-white hover:border-ink/30"}`}
            >
              {on && <motion.span layoutId="pay-method" className="absolute inset-0 rounded-[18px] bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative flex items-center gap-2 font-bold">
                <Icon width={17} height={17} className={on ? "text-brand" : "text-muted"} /> {label}
              </span>
              <span className={`relative mt-0.5 text-[11px] ${on ? "text-white/60" : "text-muted"}`}>{note}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={method} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }} className="mt-5">
          {method === "upi" && (
            <Field
              label="UPI ID"
              inputMode="email"
              autoComplete="off"
              placeholder="name@bank"
              value={detail.upi}
              error={error}
              onChange={(e) => set(e.target.value)}
              hint={`Test: any ID pays. ${TEST_VALUES.fail} fails, ${TEST_VALUES.slow} stays pending.`}
            />
          )}
          {method === "card" && (
            <Field
              label="Card number"
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="4111 1111 1111 1111"
              value={detail.card}
              error={error}
              onChange={(e) => set(e.target.value.replace(/[^\d ]/g, "").slice(0, 19))}
              hint={`Test: ${TEST_VALUES.failCard} is declined.`}
            />
          )}
          {method === "netbanking" && (
            <SelectField label="Bank" value={detail.netbanking} error={error} onChange={(e) => set(e.target.value)} required options={["Choose your bank", "Test bank one", "Test bank two", "Test bank three"]} />
          )}
          {method === "wallet" && (
            <SelectField label="Wallet" value={detail.wallet} error={error} onChange={(e) => set(e.target.value)} required options={["Choose a wallet", "Test wallet one", "Test wallet two"]} />
          )}
          {method === "emi" && (
            <div role="radiogroup" aria-label="EMI plan" className="grid gap-2">
              {[3, 6, 9].map((m) => (
                <label
                  key={m}
                  className={`flex min-h-12 cursor-pointer items-center justify-between rounded-2xl border-[1.5px] px-4 transition-colors ${detail.emi === String(m) ? "border-ink bg-white" : "border-line bg-white/60"}`}
                >
                  <span className="flex items-center gap-3 font-semibold">
                    <input type="radio" name="emi" className="accent-ink" checked={detail.emi === String(m)} onChange={() => set(String(m))} />
                    {m} months
                  </span>
                  <span className="text-sm font-bold tabular-nums">{rupees(Math.ceil(total / m))}/mo</span>
                </label>
              ))}
              {error && (
                <p role="alert" className="text-[13px] font-medium text-danger">
                  {error}
                </p>
              )}
              <p className="text-xs text-muted">Bank interest may apply. The gateway shows the final EMI before you confirm.</p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <Button size="lg" className="mt-6 w-full" loading={busy} onClick={() => void pay()}>
        {!busy && <LockIcon width={17} height={17} />}
        {busy ? "Talking to your bank…" : `Pay ${rupees(total)}`}
      </Button>
      <p className="mt-3 text-center text-xs text-muted">Order {order.id}</p>
    </Dialog>
  );
}
