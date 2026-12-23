"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { contactSchema, fieldErrors } from "@/lib/validation";
import { Button, Field, SelectField, TextArea, useToast } from "../kit";
import { burstConfetti } from "../motion";

const TOPICS = ["Pick a topic", "Choosing a course", "Payments and refunds", "Live classes", "Certificates", "Something else"];
const COOLDOWN = 60_000; // the API rate-limits too; this just stops double sends

export function ContactForm() {
  const toast = useToast();
  const opened = useRef(0);
  const lastSent = useRef(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState<string | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    // bot checks: hidden field must stay empty, and humans take more than 3 seconds
    if (fd.get("website") || performance.now() - opened.current < 3000) return toast({ tone: "error", text: "Please wait a moment and try again." });
    if (performance.now() - lastSent.current < COOLDOWN) return toast({ tone: "error", text: "You just sent a message. Give us a minute." });
    const parsed = contactSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) {
      const errs = fieldErrors(parsed.error);
      setErrors(errs);
      form.querySelector<HTMLElement>(`[name="${Object.keys(errs)[0]}"]`)?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    await new Promise((r) => setTimeout(r, 800)); // stands in for POST /api/v1/support/tickets
    lastSent.current = performance.now();
    setBusy(false);
    setTicket(`SUP-${crypto.randomUUID().slice(0, 6).toUpperCase()}`);
    const r = form.getBoundingClientRect();
    burstConfetti(r.left + r.width / 2, r.top + 120);
  };

  return (
    <div className="relative rounded-[32px] border-[1.5px] border-white bg-white/85 p-5 shadow-[0_30px_60px_-40px_rgb(43_45_51/0.6)] backdrop-blur sm:p-8">
      <AnimatePresence mode="wait">
        {ticket ? (
          <motion.div key="ok" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-8 text-center" role="status">
            <p className="font-hand text-3xl text-brand-deep">got it!</p>
            <h2 className="mt-2 text-2xl font-extrabold">We will reply within a working day</h2>
            <p className="mt-4 text-sm text-muted">Your ticket reference</p>
            <p className="mt-1 inline-block rounded-pill bg-ink px-5 py-2 font-mono text-lg font-bold tracking-wider text-brand">{ticket}</p>
            <p className="mx-auto mt-4 max-w-xs text-sm text-muted">Mention it if you write again, so we can find your conversation quickly.</p>
            <Button variant="ghost" className="mt-6" onClick={() => setTicket(null)}>
              Send another message
            </Button>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            noValidate
            onSubmit={submit}
            onFocus={() => (opened.current ||= performance.now())}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-5"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Your name" name="name" autoComplete="name" error={errors.name} />
              <Field label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
            </div>
            <SelectField label="What is it about?" name="topic" options={TOPICS} required defaultValue="" error={errors.topic} />
            <TextArea label="Message" name="message" rows={5} placeholder="Tell us what happened, and add a payment ID if it is about a payment." error={errors.message} />
            {/* honeypot: hidden from people, filled by bots */}
            <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
              <label>
                Website <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <Button type="submit" size="lg" loading={busy} arrow className="w-full sm:w-auto">
              Send message
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
