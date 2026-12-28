import type { Metadata } from "next";
import { ButtonLink } from "@/components/kit";
import { PosterCard } from "@/components/course-card";
import { Confetti } from "@/components/site/confetti";

export const metadata: Metadata = {
  title: "Application received",
  robots: { index: false },
};

/* Three of the course card's posters, one for every step. */
const NEXT = [
  { t: "We read it", d: "Within 5 working days. A real person, not a filter.", category: "Aptitude", who: "priya-shah", object: "resume-that-gets-shortlisted", hook: "5 working days" },
  { t: "A 20-minute demo", d: "You teach your sample topic to two of our tutors.", category: "System Design", who: "arjun-rao", object: "group-discussion-bootcamp", hook: "Your sample topic" },
  { t: "Your first batch", d: "We plan the schedule together and handle the rest.", category: "DSA", who: "neha-kapoor", object: "campus-placement-starter", hook: "Planned together" },
];

export default function TeachThanks() {
  return (
    <div className="mx-auto max-w-4xl px-5 pt-8 text-center sm:px-8">
      <Confetti />
      <p className="font-hand text-3xl text-brand-deep">yay!</p>
      <h1 className="mt-2 text-[clamp(2.2rem,1.5rem+3vw,3.6rem)] font-extrabold leading-[1.04] tracking-[-0.04em]">
        Application received. Thank you.
      </h1>
      <p className="mx-auto mt-4 max-w-lg text-lg text-ink/70">
        We sent a copy to your email. Here is what happens next.
      </p>
      <ol className="mx-auto mt-10 grid max-w-[22rem] gap-4 text-left sm:max-w-none sm:grid-cols-3 lg:gap-5">
        {NEXT.map((s, i) => (
          <li key={s.t} className="animate-in" style={{ animationDelay: `${0.2 + i * 0.1}s` }}>
            <PosterCard category={s.category} who={`/tutors/${s.who}.webp`} object={s.object} says={[`Step ${i + 1}`, s.hook]} className="tutor-card">
              <h2 className="relative px-0.5 text-lg leading-[1.15]">{s.t}</h2>
              <p className="relative px-0.5 pb-1 pt-2 text-sm text-ink/80">{s.d}</p>
            </PosterCard>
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
