import type { Metadata } from "next";
import { AnimatedTitle } from "@/components/motion";
import { TutorDirectory } from "@/components/site/tutors";

export const metadata: Metadata = {
  title: "Tutors",
  description:
    "Meet the tutors who teach live placement-prep classes. Every tutor is interviewed and approved before teaching.",
};

export default function TutorsPage() {
  return (
    <>
      <AnimatedTitle as="h1" by="words" text="Meet your tutors" className="mx-auto px-5 pt-8 text-center text-[clamp(2.2rem,1.3rem+3.6vw,4.5rem)] leading-[1.03] sm:pt-12" />
      <p className="mx-auto mt-4 max-w-xl px-5 text-balance text-center text-lg text-ink/80">
        Every tutor passes a demo class and a background check before they teach. Most still interview candidates at their day jobs.
      </p>
      <TutorDirectory />
    </>
  );
}
