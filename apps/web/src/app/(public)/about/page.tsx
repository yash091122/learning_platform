import type { Metadata } from "next";
import { ButtonLink, HandNote } from "@/components/kit";
import { Counter, Reveal } from "@/components/motion";
import { AvatarStack } from "@/components/ui";
import { StarIcon } from "@/components/icons";
import { STATS, TUTORS } from "@/lib/catalog";
import { BRAND } from "@/lib/site";
import { Glass } from "@/components/glass";

export const metadata: Metadata = {
  title: "About us",
  description: `Why ${BRAND} exists, and how we run live placement prep.`,
};

const BELIEFS = [
  {
    t: "Live beats recorded",
    d: "A real class, at a fixed time, with people you will see again next week. That is what keeps you going in week six.",
    tone: "bg-blush",
  },
  {
    t: "Small batches",
    d: "Big enough to learn from others’ questions, small enough that your tutor knows your name.",
    tone: "bg-violet",
  },
  {
    t: "Honest feedback",
    d: "Mock interviews are only useful if someone tells you what went wrong. Our tutors do, kindly.",
    tone: "bg-butter",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-6 sm:px-8 sm:pt-10">
      <p className="font-hand text-2xl text-brand-deep">
        hi, we’re {BRAND}
      </p>
      <h1 className="mt-2 max-w-4xl text-[clamp(2.4rem,1.5rem+3.8vw,4.6rem)] font-extrabold leading-[1.02] tracking-[-0.045em]">
        We started this because placement prep felt lonely.
      </h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <p className="text-lg leading-relaxed text-ink/75">
          Most of us prepared alone, at 2 AM, with a hundred browser tabs open
          and no idea if we were getting better. We got placed eventually, but
          it took longer than it should have.
        </p>
        <p className="text-lg leading-relaxed text-ink/75">
          So we built the thing we wanted: live classes on fixed days, taught by
          people who interview candidates for a living, with a batch of students
          going through the same season as you.
        </p>
      </div>

      <Reveal className="mt-14 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { v: STATS.students, s: "+", k: "students taught" },
          { v: STATS.tutors, s: "", k: "approved tutors" },
          { v: STATS.courses, s: "", k: "live courses" },
          { v: STATS.avgRating, s: "", k: "average rating", raw: true },
        ].map((x, i) => (
          <div
            key={x.k}
            data-reveal
            className={`rounded-[28px] p-6 ${i === 0 ? "bg-ink text-white" : "wob relative"}`}
          >
            {i > 0 && <Glass most={28} />}
            <p className="text-[clamp(2.2rem,1.6rem+2vw,3.2rem)] font-extrabold tracking-tight">
              {x.raw ? x.v : <Counter value={x.v} grouped />}
              {x.s}
              {x.raw && (
                <StarIcon
                  width={30}
                  height={30}
                  className="ml-1 inline text-warning"
                />
              )}
            </p>
            <p
              className={`text-sm font-semibold ${i === 0 ? "text-white/60" : "text-muted"}`}
            >
              {x.k}
            </p>
          </div>
        ))}
      </Reveal>

      <section className="mt-20">
        <h2 className="text-[clamp(1.9rem,1.3rem+2.4vw,3rem)] font-extrabold tracking-[-0.035em]">
          Three things we believe
        </h2>
        <Reveal className="mt-8 grid gap-5 md:grid-cols-3">
          {BELIEFS.map((b, i) => (
            <div
              key={b.t}
              data-reveal
              className={`rounded-[32px] p-7 ${b.tone} ${i === 1 ? "md:mt-10" : ""}`}
            >
              <span className="text-5xl font-extrabold text-ink/60">
                0{i + 1}
              </span>
              <h3 className="mt-2 text-xl font-extrabold">{b.t}</h3>
              <p className="mt-2 leading-relaxed text-ink/75">{b.d}</p>
            </div>
          ))}
        </Reveal>
      </section>

      <section className="wob relative mt-20 flex flex-col items-start gap-6 rounded-[36px] p-7 sm:flex-row sm:items-center sm:p-10">
        <Glass most={36} />
        <AvatarStack seeds={TUTORS.map((t) => t.avatarSeed)} size={52} />
        <div className="flex-1">
          <p className="text-xl font-extrabold">The people who teach</p>
          <p className="text-ink/70">
            Working engineers, analysts and hiring managers who teach in the
            evenings.
          </p>
        </div>
        <ButtonLink href="/tutors" variant="dark" arrow>
          Meet them
        </ButtonLink>
      </section>

      <div className="mt-16 flex flex-col items-center gap-4 text-center">
        <HandNote arrow="down-right">come say hi</HandNote>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href="/courses" size="lg" arrow>
            Browse courses
          </ButtonLink>
          <ButtonLink href="/teach" variant="ghost" size="lg">
            Teach with us
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
