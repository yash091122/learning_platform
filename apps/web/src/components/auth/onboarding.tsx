"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { EMPTY_ONBOARDING, readOnboarding, roleHome, safeNext, saveOnboarding, wait, type Onboarding } from "@/lib/mock-auth";
import { Button, Field, SelectField } from "../kit";
import { Toggle } from "../ui";
import { burstConfetti } from "../motion";
import { AuthHead } from "./shell";

const BRANCHES = ["Pick your branch", "CSE / IT", "ECE / EEE", "Mechanical", "Civil", "MCA / BCA", "Other"];
const YEARS = ["Pick your year", "2nd year", "Pre-final year", "Final year", "Graduated"];
const TARGETS = ["Product companies", "Service companies", "Startups", "Analytics & consulting", "Core engineering", "Government & PSUs"];
const GOALS = [
  { id: "first", label: "Land my first job offer" },
  { id: "intern", label: "Get a good internship" },
  { id: "switch", label: "Switch to a better role" },
];
const SLOTS = [
  { id: "morning", label: "Mornings", sub: "7–9 AM" },
  { id: "evening", label: "Evenings", sub: "6–9 PM" },
  { id: "late", label: "Late night", sub: "9–11 PM" },
  { id: "weekend", label: "Weekends", sub: "Sat & Sun" },
];
const STEPS = ["About you", "Your goal", "Your schedule"];

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-11 rounded-pill border-[1.5px] px-4 text-sm font-bold transition-colors ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"}`}
    >
      {children}
    </motion.button>
  );
}

export function OnboardingFlow() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [o, setO] = useState<Onboarding>(EMPTY_ONBOARDING);
  const [dir, setDir] = useState(1);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setO(readOnboarding()), 0); // resume saved progress
    return () => clearTimeout(t);
  }, []);

  const update = (patch: Partial<Onboarding>) => setO((x) => ({ ...x, ...patch }));
  const go = async (step: number) => {
    const saved = { ...o, step };
    saveOnboarding(saved); // PATCH /api/v1/me/onboarding
    setDir(step > o.step ? 1 : -1);
    if (step >= STEPS.length) {
      setBusy(true);
      burstConfetti(window.innerWidth / 2, window.innerHeight / 2, 50);
      await wait(900);
      router.push(safeNext(next, roleHome("student")));
      return;
    }
    setO(saved);
  };

  return (
    <div>
      {/* step dots */}
      <div className="mb-7 flex items-center justify-between">
        <ol className="flex items-center gap-2" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === o.step ? "step" : undefined}>
              <motion.span
                className={`block h-2.5 rounded-pill ${i <= o.step ? "bg-ink" : "bg-line"}`}
                animate={{ width: i === o.step ? 32 : 10 }}
                transition={{ type: "spring", stiffness: 300, damping: 24 }}
              />
              <span className="sr-only">
                Step {i + 1}: {s}
                {i < o.step ? " (done)" : ""}
              </span>
            </li>
          ))}
        </ol>
        <span className="text-sm font-semibold text-muted">
          {Math.min(o.step + 1, STEPS.length)} of {STEPS.length}
        </span>
      </div>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div
          key={o.step}
          custom={dir}
          initial={{ opacity: 0, x: dir * 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: dir * -40 }}
          transition={{ type: "spring", stiffness: 260, damping: 28 }}
        >
          {o.step === 0 && (
            <div className="space-y-4">
              <AuthHead note="nice to meet you" title="Tell us about college" sub="So we can suggest the right batch for you." />
              <Field label="College" autoFocus value={o.college} onChange={(e) => update({ college: e.target.value })} placeholder="Start typing your college name" autoComplete="organization" />
              <SelectField label="Branch" required options={BRANCHES} value={o.branch} onChange={(e) => update({ branch: e.target.value })} />
              <SelectField label="Year" required options={YEARS} value={o.year} onChange={(e) => update({ year: e.target.value })} />
            </div>
          )}
          {o.step === 1 && (
            <div>
              <AuthHead note="dream big" title="Where are you aiming?" sub="Pick all that apply. You can change this later." />
              <p className="mb-2 text-sm font-semibold">Target companies</p>
              <div className="flex flex-wrap gap-2">
                {TARGETS.map((t) => (
                  <Chip key={t} on={o.targets.includes(t)} onClick={() => update({ targets: o.targets.includes(t) ? o.targets.filter((x) => x !== t) : [...o.targets, t] })}>
                    {t}
                  </Chip>
                ))}
              </div>
              <fieldset className="mt-6">
                <legend className="mb-2 text-sm font-semibold">Main goal</legend>
                <div className="space-y-2">
                  {GOALS.map((g) => (
                    <label
                      key={g.id}
                      className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-[20px] border-[1.5px] px-4 font-bold transition-colors ${o.goal === g.id ? "border-ink bg-brand-soft" : "border-line bg-white hover:border-ink/40"}`}
                    >
                      <input type="radio" name="goal" value={g.id} checked={o.goal === g.id} onChange={() => update({ goal: g.id })} className="peer sr-only" />
                      <span className={`grid h-5 w-5 place-items-center rounded-full border-2 peer-focus-visible:shadow-[0_0_0_4px_var(--color-brand-soft)] ${o.goal === g.id ? "border-ink" : "border-line"}`}>
                        {o.goal === g.id && <motion.span layoutId="goal-dot" className="h-2.5 w-2.5 rounded-full bg-ink" />}
                      </span>
                      {g.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          )}
          {o.step === 2 && (
            <div>
              <AuthHead note="last one!" title="When can you attend?" sub="We will highlight batches at this time." />
              <div className="grid grid-cols-2 gap-2">
                {SLOTS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={o.slot === s.id}
                    onClick={() => update({ slot: s.id })}
                    className={`rounded-[20px] border-[1.5px] p-4 text-left transition-colors ${o.slot === s.id ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"}`}
                  >
                    <span className="block font-extrabold">{s.label}</span>
                    <span className={`text-xs ${o.slot === s.id ? "text-white/70" : "text-muted"}`}>{s.sub} IST</span>
                  </button>
                ))}
              </div>
              <p className="mb-1 mt-6 text-sm font-semibold">Class reminders</p>
              <ul className="divide-y divide-line rounded-[20px] border-[1.5px] border-line bg-white px-4">
                {(
                  [
                    ["email", "Email"],
                    ["whatsapp", "WhatsApp"],
                    ["push", "Browser notifications"],
                  ] as const
                ).map(([k, label]) => (
                  <li key={k} className="flex min-h-14 items-center justify-between">
                    <span className="font-semibold">{label}</span>
                    <Toggle on={o.notify[k]} onChange={() => update({ notify: { ...o.notify, [k]: !o.notify[k] } })} label={`${label} reminders`} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-8 flex items-center gap-3">
        {o.step > 0 && (
          <Button variant="ghost" onClick={() => go(o.step - 1)}>
            Back
          </Button>
        )}
        <button type="button" onClick={() => go(o.step + 1)} className="ml-auto min-h-11 px-3 text-sm font-bold text-muted hover:text-ink">
          Skip
        </button>
        <Button onClick={() => go(o.step + 1)} loading={busy} arrow>
          {o.step === STEPS.length - 1 ? "Finish" : "Next"}
        </Button>
      </div>
    </div>
  );
}
