"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { DEMOS, getTutor } from "@/lib/catalog";
import { istTime, shortDate } from "@/lib/site";
import { fieldErrors } from "@/lib/validation";
import { z } from "zod";
import { ClockIcon } from "../icons";
import { Avatar } from "../ui";
import { Button, ButtonLink, Dialog, Field, SeatsBar } from "../kit";
import { burstConfetti } from "../motion";
import { Glass } from "../glass";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.string().trim().email("Enter a valid email"),
});

export function DemoList() {
  const [pick, setPick] = useState<(typeof DEMOS)[number] | null>(null);
  const [done, setDone] = useState<string[]>([]);
  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <ul className="grid gap-5 md:grid-cols-3">
        {DEMOS.map((d, i) => {
          const t = getTutor(d.tutor);
          const left = d.seats - d.registered;
          const booked = done.includes(d.id);
          return (
            <motion.li
              key={d.id}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 140, damping: 18, delay: 0.1 + i * 0.08 }}
              className={`flex flex-col rounded-[32px] p-6 ${i === 0 ? "border-[1.5px] border-ink bg-ink text-white" : "wob relative"}`}
            >
              {i > 0 && <Glass most={32} />}
              <p className={`text-sm font-bold ${i === 0 ? "text-brand" : "text-brand-deep"}`}>
                {shortDate(d.date)} · {istTime(d.time)} IST
              </p>
              <h2 className="mt-2 text-xl font-extrabold leading-snug">{d.title}</h2>
              <p className={`mt-2 flex items-center gap-1.5 text-sm ${i === 0 ? "text-white/65" : "text-muted"}`}>
                <ClockIcon width={15} height={15} /> {d.mins} minutes, live
              </p>
              {t && (
                <p className="mt-4 flex items-center gap-2 text-sm font-semibold">
                  <Avatar seed={t.avatarSeed} size={32} ring={false} /> {t.name}
                </p>
              )}
              <div className="mt-auto pt-6">
                <SeatsBar left={left} total={d.seats} dark={i === 0} />
                {booked ? (
                  <p className="mt-4 rounded-pill bg-mint px-4 py-3 text-center text-sm font-bold text-ink">✓ You are registered</p>
                ) : (
                  <Button variant={i === 0 ? "primary" : "dark"} className="mt-4 w-full" disabled={left <= 0} onClick={() => setPick(d)}>
                    {left > 0 ? "Save my seat" : "Full"}
                  </Button>
                )}
              </div>
            </motion.li>
          );
        })}
      </ul>
      <Register demo={pick} onClose={() => setPick(null)} onDone={(id) => setDone((x) => [...x, id])} />
    </div>
  );
}

function Register({ demo, onClose, onDone }: { demo: (typeof DEMOS)[number] | null; onClose: () => void; onDone: (id: string) => void }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);
  const close = () => {
    setOk(false);
    setErrors({});
    onClose();
  };
  return (
    <Dialog open={!!demo} onClose={close} title={ok ? "You are in!" : "Save your seat"}>
      <AnimatePresence mode="wait">
        {ok ? (
          <motion.div key="ok" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <p className="text-ink/75">
              The joining link is on its way to your email. We will remind you 30 minutes before {demo && `${istTime(demo.time)} IST on ${shortDate(demo.date)}`}.
            </p>
            <div className="relative mt-5 overflow-hidden rounded-[24px] bg-brand p-5">
              <p className="font-hand text-2xl">a little thank-you</p>
              <p className="mt-1 text-lg font-extrabold">15% off any course for 48 hours after the demo</p>
              <p className="mt-1 text-sm text-ink/70">The code appears in your email once you attend.</p>
            </div>
            <div className="mt-5 flex gap-3">
              <Button variant="dark" className="flex-1" onClick={close}>
                Done
              </Button>
              <ButtonLink href="/courses" variant="ghost">
                Browse courses
              </ButtonLink>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="f"
            noValidate
            exit={{ opacity: 0 }}
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const parsed = schema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
              if (!parsed.success) return setErrors(fieldErrors(parsed.error));
              setErrors({});
              setBusy(true);
              await new Promise((r) => setTimeout(r, 700)); // stands in for POST /api/v1/demos/:id/registrations
              setBusy(false);
              setOk(true);
              if (demo) onDone(demo.id);
              burstConfetti(window.innerWidth / 2, window.innerHeight / 2);
            }}
          >
            <p className="text-sm font-semibold text-muted">{demo?.title}</p>
            <Field label="Name" name="name" autoComplete="name" error={errors.name} />
            <Field label="Email" name="email" type="email" autoComplete="email" error={errors.email} hint="We send the joining link here." />
            <Button type="submit" size="lg" loading={busy} className="w-full">
              Register for free
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </Dialog>
  );
}
