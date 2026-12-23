"use client";

import { motion } from "motion/react";
import { AuthHead } from "@/components/auth/shell";
import { CheckIcon, ClockIcon, WhatsAppIcon } from "@/components/icons";
import { ButtonLink } from "@/components/kit";
import { CONTACT } from "@/lib/site";
import { application } from "@/lib/tutor";

/* A tutor whose application is still pending sees only this screen. */
export function PendingApproval() {
  const current = application.steps.findIndex((s) => !s.done);
  return (
    <>
      <AuthHead note={`Applied on ${application.submitted}`} title="Waiting for approval" sub="We review every tutor by hand. Most reviews finish within 3 working days." />
      <ol className="relative mt-6 space-y-5 pl-11">
        <span aria-hidden className="absolute bottom-4 left-[17px] top-4 w-0.5 bg-line" />
        {application.steps.map((s, i) => (
          <motion.li key={s.label} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.1 }} className="relative">
            <span
              className={`absolute -left-11 grid h-9 w-9 place-items-center rounded-full ${s.done ? "bg-success text-white" : i === current ? "bg-brand text-ink" : "bg-white text-muted ring-2 ring-line"}`}
            >
              {s.done ? <CheckIcon width={16} height={16} strokeWidth={3} /> : i === current ? <ClockIcon width={16} height={16} /> : i + 1}
              {i === current && <span className="absolute inset-0 animate-ping rounded-full bg-brand/40 [animation-duration:2.4s]" />}
            </span>
            <p className={`pt-1.5 font-bold ${s.done || i === current ? "" : "text-muted"}`}>{s.label}</p>
            {i === current && <p className="text-sm text-muted">In progress. We will email you as soon as it moves.</p>}
          </motion.li>
        ))}
      </ol>
      <div className="mt-8 flex flex-col gap-2 sm:flex-row">
        <ButtonLink href="/contact" className="flex-1">
          Contact support
        </ButtonLink>
        <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-pill border-[1.5px] border-line font-bold hover:bg-white">
          <WhatsAppIcon width={18} height={18} /> WhatsApp us
        </a>
      </div>
    </>
  );
}
