import type { Metadata } from "next";
import { TeachForm } from "@/components/site/teach-form";
import { HandNote } from "@/components/kit";
import { ParallaxStage } from "@/components/motion";
import { Stage, StageRed, StageTitle } from "@/components/stage";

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
    <Stage category="DSA" className="-mt-24 sm:-mt-28">
      <ParallaxStage className="relative">
        <div className="grid overflow-clip lg:grid-cols-[43%_1fr] xl:grid-cols-[max(43%,calc(var(--left)+29rem))_1fr]">
          <div className="relative flex flex-col lg:sticky lg:top-0 lg:h-[clamp(700px,100dvh,920px)]">
            <StageRed view={{ id: "teach", art: null, tilt: 0 }} cover="group-discussion-bootcamp" who="/tutors/neha-kapoor.webp" wide="lg">
              <p className="font-hand text-2xl leading-none">psst, you’d be great at this</p>
              <StageTitle text="Teach the class you wish you had." />
              <p className="mt-4 max-w-[15rem] sm:max-w-[20rem] text-[17px] font-medium leading-snug">You have been on interview panels. You know what students get wrong.</p>
            </StageRed>
            <ul className="grid gap-2 py-5 pl-[var(--left)] pr-[var(--right)] sm:grid-cols-3 lg:-ml-3 lg:pb-8 lg:pr-0">
              {PERKS.map((p) => (
                <li key={p.k} className="frost flex items-baseline gap-3 rounded-[22px] px-4 py-3.5 lg:px-3 sm:flex-col sm:gap-1">
                  <span className="shrink-0 text-xl font-bold leading-tight tracking-tight lg:text-base">{p.k}</span>
                  <span className="text-[13px] leading-snug text-ink/75">{p.v}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="stage-view min-w-0 pb-10 pt-4 lg:pt-[clamp(7.5rem,15dvh,9.5rem)]">
            <div className="stage-pad">
              <p className="max-w-lg text-lg leading-relaxed text-ink/80">Teach two or three evenings a week, live, to batches small enough to know everyone’s name.</p>
              <HandNote arrow="down-right" className="mb-3 mt-5">
                takes about 6 minutes
              </HandNote>
              <TeachForm />
            </div>
          </div>
        </div>
      </ParallaxStage>
    </Stage>
  );
}
