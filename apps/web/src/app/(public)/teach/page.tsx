import type { Metadata } from "next";
import { TeachForm } from "@/components/site/teach-form";
import { HandNote } from "@/components/kit";

export const metadata: Metadata = {
  title: "Teach with us",
  description:
    "Teach live placement-prep classes in the evenings. Fixed weekly slots, fair pay, and students who show up.",
};

const PERKS = [
  { k: "₹1,500–₹4,000", v: "per live hour, based on experience" },
  { k: "2–3 evenings", v: "a week, slots you choose" },
  { k: "We handle", v: "marketing, payments, tech and support" },
];

export default function TeachPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-6 sm:px-8 sm:pt-10">
      <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="-rotate-2 font-hand text-2xl text-brand-deep">
            psst, you’d be great at this
          </p>
          <h1 className="mt-2 text-[clamp(2.2rem,1.5rem+3vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.04em]">
            Teach the class you wish you had.
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-ink/70">
            You have been on interview panels. You know what students get wrong.
            Teach two or three evenings a week, live, to batches small enough to
            know everyone’s name.
          </p>
          <ul className="mt-8 space-y-3">
            {PERKS.map((p, i) => (
              <li
                key={p.k}
                className={`flex items-baseline gap-4 rounded-[24px] p-5 ${["bg-brand-soft", "bg-violet-soft", "bg-white/80"][i]}`}
              >
                <span className="text-2xl font-extrabold tracking-tight">
                  {p.k}
                </span>
                <span className="text-sm text-ink/70">{p.v}</span>
              </li>
            ))}
          </ul>
          <HandNote arrow="down-right" className="mt-8 hidden lg:inline-flex">
            takes about 6 minutes
          </HandNote>
        </div>
        <TeachForm />
      </div>
    </div>
  );
}
