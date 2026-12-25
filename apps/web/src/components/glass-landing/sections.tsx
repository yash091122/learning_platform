import Link from "next/link";
import type { ReactNode } from "react";
import { BrainIcon, BrandMark, ChatIcon, CodeIcon, FileIcon, ServerIcon, TargetIcon } from "@/components/icons";
import { Accordion } from "@/components/kit";
import { Avatar } from "@/components/ui";
import { activeCourses, HOME_FAQ, TUTORS, type Course } from "@/lib/catalog";
import { BRAND, CONTACT, dayPattern, FOOTER_LINKS, istTime, rupees, shortDate } from "@/lib/site";
import { GlassButtonLink } from "./glass-nav";

const ICONS = { code: CodeIcon, brain: BrainIcon, server: ServerIcon, chat: ChatIcon, file: FileIcon, target: TargetIcon };
const TINTS = {
  dark: "bg-butter/35 border-butter",
  violet: "bg-violet-soft border-violet",
  peach: "bg-brand-soft border-brand",
  mint: "bg-mint/25 border-mint",
};
const WEEK = [[1, "Monday"], [2, "Tuesday"], [3, "Wednesday"], [4, "Thursday"], [5, "Friday"], [6, "Saturday"], [0, "Sunday"]] as const;

function Section({ id, title, intro, display, children }: { id: string; title: string; intro: string; display: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mx-auto max-w-[1200px] scroll-mt-28 py-12 lg:py-20">
      <h2 id={`${id}-title`} className={`${display} text-[clamp(2.1rem,1.5rem+2.6vw,3.75rem)] leading-[1.08]`}>{title}</h2>
      <p className="mt-3 max-w-xl text-lg text-ink-2">{intro}</p>
      <div className="mt-8">{children}</div>
    </section>
  );
}

/** Every open batch, sorted into the day it meets. */
function classesOn(day: number) {
  return activeCourses
    .flatMap((course) => course.batches.filter((b) => b.seatsLeft > 0 && b.days.includes(day)).map((batch) => ({ course, batch })))
    .sort((a, b) => a.batch.time.localeCompare(b.batch.time));
}

export function Timetable({ display }: { display: string }) {
  return (
    <Section id="week" display={display} title="Pick your days" intro="Classes meet on the same days every week, so prep fits around college. Times are in IST.">
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
        {WEEK.map(([day, name]) => {
          const classes = classesOn(day);
          return (
            <li key={name} className="rounded-[28px] border-[1.5px] border-line bg-white/80 p-3">
              <h3 className="px-1 pb-3 font-extrabold">{name}</h3>
              <ul className="space-y-2">
                {classes.map(({ course, batch }) => (
                  <li key={batch.id}>
                    <Link href={`/courses/${course.slug}`} className={`block rounded-[20px] border-[1.5px] p-3 transition-transform hover:-translate-y-0.5 ${TINTS[course.tone]}`}>
                      <span className="block text-sm font-bold">{istTime(batch.time)}</span>
                      <span className="mt-1 block text-sm leading-snug">{course.title}</span>
                    </Link>
                  </li>
                ))}
                {classes.length === 0 && <li className="px-1 text-sm text-ink-2">No classes. Rest or revise.</li>}
              </ul>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

function CourseCard({ course }: { course: Course }) {
  const Icon = ICONS[course.icon];
  const batch = course.batches.find((b) => b.seatsLeft > 0);
  return (
    <Link href={`/courses/${course.slug}`} className={`flex h-full flex-col rounded-card border-[1.5px] p-6 transition-transform hover:-translate-y-1 ${TINTS[course.tone]}`}>
      <span className="flex items-center justify-between">
        <span className="grid size-12 place-items-center rounded-full bg-white/80"><Icon width={24} height={24} aria-hidden /></span>
        <span className="text-sm font-semibold">{course.level}</span>
      </span>
      <h3 className="mt-6 text-2xl font-extrabold leading-tight">{course.title}</h3>
      <p className="mt-2 text-ink-2">{course.short}</p>
      <span className="mt-auto flex items-end justify-between gap-4 pt-8">
        <span className="text-2xl font-extrabold">{rupees(batch?.pricePaise ?? course.pricePaise)}</span>
        <span className="text-right text-sm text-ink-2">
          {batch ? <>{dayPattern(batch.days)}<br />Starts {shortDate(batch.start)}</> : "Batches full"}
        </span>
      </span>
    </Link>
  );
}

export function Courses({ display }: { display: string }) {
  return (
    <Section id="courses" display={display} title="Start with your weak spot" intro="Each course covers one part of the placement process. Take one, or stack a few.">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {activeCourses.slice(0, 6).map((c) => <li key={c.slug}><CourseCard course={c} /></li>)}
      </ul>
      <div className="mt-8"><GlassButtonLink href="/courses" tone="clear">All {activeCourses.length} courses</GlassButtonLink></div>
    </Section>
  );
}

const STEPS = [
  ["Choose a batch", "Pick the days and time you can keep every week, then pay online."],
  ["Show up live", "Join from your browser. Ask in chat or raise your hand while the tutor teaches."],
  ["Practise between classes", "Work through assignments and tests. Recordings are there when you need a second look."],
  ["Finish with proof", "Attend 60% of classes, submit the final assignment and get a certificate anyone can verify."],
];

export function HowItWorks({ display }: { display: string }) {
  return (
    <Section id="how" display={display} title="From sign-up to certificate" intro="Four steps, all in one place. Nothing to install.">
      <ol className="grid gap-x-10 rounded-card bg-ink px-6 py-4 text-white md:grid-cols-2 lg:px-10">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="flex gap-5 py-6">
            <span aria-hidden="true" className={`${display} w-10 shrink-0 text-5xl leading-none text-brand`}>{i + 1}</span>
            <div>
              <h3 className="text-xl font-extrabold">{title}</h3>
              <p className="mt-1 text-white/80">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function Tutors({ display }: { display: string }) {
  return (
    <Section id="tutors" display={display} title="Meet the people teaching" intro="The same tutor stays with your batch from the first class to the last.">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TUTORS.filter((t) => t.approved).slice(0, 4).map((t) => (
          <li key={t.slug}>
            <Link href={`/tutors/${t.slug}`} className="flex h-full items-center gap-4 rounded-card border-[1.5px] border-line bg-white/80 p-5 transition-transform hover:-translate-y-1 lg:flex-col lg:items-start">
              <Avatar seed={t.avatarSeed} size={84} ring={false} />
              <span>
                <span className="block text-lg font-extrabold">{t.name}</span>
                <span className="mt-1 block text-ink-2">{t.headline}</span>
                <span className="mt-2 block text-sm font-semibold">{t.subjects.slice(0, 2).join(", ")}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function Questions({ display }: { display: string }) {
  return (
    <Section id="faq" display={display} title="Before you join" intro="Straight answers on classes, payments and refunds.">
      <div className="max-w-3xl"><Accordion items={HOME_FAQ} defaultOpen={0} /></div>
    </Section>
  );
}

export function Closing({ display }: { display: string }) {
  return (
    <section className="relative isolate mx-auto max-w-[1200px] overflow-hidden rounded-card bg-violet-soft px-6 py-16 text-center lg:py-24">
      <span aria-hidden="true" className="absolute -bottom-24 left-[8%] -z-10 size-64 rounded-full bg-violet/50" />
      <span aria-hidden="true" className="absolute -top-16 right-[10%] -z-10 size-44 rounded-full bg-brand/50" />
      <h2 className={`${display} mx-auto max-w-[12em] text-[clamp(2.3rem,1.5rem+3.4vw,4.5rem)] leading-[1.06]`}>Try a class before you pay</h2>
      <p className="mx-auto mb-8 mt-4 max-w-md text-lg text-ink-2">Sit in on a free demo and see if the teaching suits you.</p>
      <GlassButtonLink href="/demo">Book a free demo</GlassButtonLink>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="mx-auto grid max-w-[1200px] gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <p className="flex items-center gap-2 text-xl font-extrabold"><BrandMark className="h-9 w-9" />{BRAND}</p>
        <a href={`mailto:${CONTACT.email}`} className="mt-1 flex min-h-11 items-center hover:underline">{CONTACT.email}</a>
      </div>
      {Object.entries(FOOTER_LINKS).map(([group, links]) => (
        <nav key={group} aria-label={group}>
          <h2 className="font-extrabold">{group}</h2>
          <ul>
            {links.map(({ href, label }) => <li key={href}><Link href={href} className="flex min-h-11 items-center text-ink-2 hover:underline">{label}</Link></li>)}
          </ul>
        </nav>
      ))}
    </footer>
  );
}
