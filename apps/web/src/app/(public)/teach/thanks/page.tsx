import type { Metadata } from "next";
import { ButtonLink } from "@/components/kit";
import { Confetti } from "@/components/site/confetti";

export const metadata: Metadata = {
  title: "Application received",
  robots: { index: false },
};

const NEXT = [
  {
    n: "1",
    t: "We read it",
    d: "Within 5 working days. A real person, not a filter.",
  },
  {
    n: "2",
    t: "A 20-minute demo",
    d: "You teach your sample topic to two of our tutors.",
  },
  {
    n: "3",
    t: "Your first batch",
    d: "We plan the schedule together and handle the rest.",
  },
];

export default function TeachThanks() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-8 text-center sm:px-8">
      <Confetti />
      <p className="font-hand text-3xl text-brand-deep">yay!</p>
      <h1 className="mt-2 text-[clamp(2.2rem,1.5rem+3vw,3.6rem)] font-extrabold leading-[1.04] tracking-[-0.04em]">
        Application received. Thank you.
      </h1>
      <p className="mx-auto mt-4 max-w-lg text-lg text-ink/70">
        We sent a copy to your email. Here is what happens next.
      </p>
      <ol className="mt-10 grid gap-4 text-left sm:grid-cols-3">
        {NEXT.map((s, i) => (
          <li
            key={s.n}
            className={`animate-in rounded-[28px] p-6 ${["bg-white/85", "bg-brand-soft", "bg-ink text-white"][i]}`}
            style={{ animationDelay: `${0.2 + i * 0.1}s` }}
          >
            <span
              className={`text-4xl font-extrabold ${i === 2 ? "text-brand" : "text-ink/20"}`}
            >
              {s.n}
            </span>
            <p className="mt-2 font-extrabold">{s.t}</p>
            <p
              className={`mt-1 text-sm ${i === 2 ? "text-white/70" : "text-ink/70"}`}
            >
              {s.d}
            </p>
          </li>
        ))}
      </ol>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/" variant="dark">
          Back to home
        </ButtonLink>
        <ButtonLink href="/tutors" variant="ghost">
          Meet the tutors
        </ButtonLink>
      </div>
    </div>
  );
}
