import type { Metadata } from "next";
import { Bagel_Fat_One } from "next/font/google";
import { GlassButtonLink, GlassNav } from "@/components/glass-landing/glass-nav";
import { Closing, Courses, Footer, HowItWorks, Questions, Timetable, Tutors } from "@/components/glass-landing/sections";

/* SIL Open Font License, free for commercial use */
const bagel = Bagel_Fat_One({ weight: "400", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "New landing preview",
  robots: { index: false, follow: false },
};

export default function LandingPreviewPage() {
  return (
    <div className="relative isolate min-h-dvh overflow-x-clip px-4 pt-4">
      {/* Soft colour behind the glass, so there is something to see through it */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-dvh overflow-hidden">
        <span className="absolute -top-20 left-[12%] size-52 rounded-full bg-violet/60" />
        <span className="absolute -top-10 right-[16%] size-36 rounded-full bg-brand/60" />
        <span className="absolute bottom-[14%] left-[56%] size-40 rounded-full bg-butter/70" />
      </div>
      <GlassNav />
      <main>
        <section className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-[1200px] flex-col items-center justify-center gap-8 py-16 text-center">
          <h1 className={`${bagel.className} max-w-[8em] text-[clamp(3rem,1.2rem+7.6vw,7.5rem)] leading-[1.04]`}>
            Walk in ready. Walk out hired.
          </h1>
          <p className="max-w-xl text-lg text-ink-2">
            Live placement classes in small batches, on fixed days every week.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <GlassButtonLink href="/courses">See courses</GlassButtonLink>
            <GlassButtonLink href="/demo" tone="clear">Free demo</GlassButtonLink>
          </div>
        </section>
        <Timetable display={bagel.className} />
        <Courses display={bagel.className} />
        <HowItWorks display={bagel.className} />
        <Tutors display={bagel.className} />
        <Questions display={bagel.className} />
        <Closing display={bagel.className} />
      </main>
      <Footer />
    </div>
  );
}
