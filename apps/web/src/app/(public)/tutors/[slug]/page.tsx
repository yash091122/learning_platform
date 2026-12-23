import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CourseTile } from "@/components/site/course-tile";
import { JsonLd } from "@/components/site/json-ld";
import { ButtonLink, Stars } from "@/components/kit";
import { Avatar } from "@/components/ui";
import { coursesByTutor, getTutor, TUTORS } from "@/lib/catalog";
import { Suspense } from "react";
import Loading from "@/app/(public)/loading";

export function generateStaticParams() {
  return TUTORS.filter((t) => t.approved).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/tutors/[slug]">): Promise<Metadata> {
  const t = getTutor((await params).slug);
  return t
    ? {
        title: t.name,
        description: `${t.name}: ${t.headline}. ${t.background.join(", ")}.`,
      }
    : { title: "Tutor not found" };
}

export default function TutorPage({ params }: PageProps<"/tutors/[slug]">) {
  return (
    <Suspense fallback={<Loading />}>
      <TutorPageBody params={params} />
    </Suspense>
  );
}

/* Reads the URL params inside Suspense so the route shell stays shared and navigation is instant. */
async function TutorPageBody({
  params,
}: Pick<PageProps<"/tutors/[slug]">, "params">) {
  const t = getTutor((await params).slug);
  if (!t || !t.approved) notFound();
  const courses = coursesByTutor(t.slug);

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: t.name,
          jobTitle: "Tutor",
          knowsAbout: t.skills,
        }}
      />
      <div className="grid gap-8 lg:grid-cols-[360px_1fr] lg:items-start">
        <div className="animate-in relative rotate-[-1.5deg] rounded-[12px] bg-white p-4 pb-6 shadow-[0_30px_60px_-34px_rgb(43_45_51/0.6)]">
          <span
            aria-hidden
            className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-3 bg-butter/70 [clip-path:polygon(4%_0,96%_6%,100%_100%,0_94%)]"
          />
          <div className="grid aspect-square place-items-center rounded-[8px] bg-brand-soft">
            <Avatar
              seed={t.avatarSeed}
              size={180}
              ring={false}
              label={t.name}
            />
          </div>
          <p className="mt-4 text-center font-hand text-2xl leading-tight text-ink/80">
            “{t.headline}”
          </p>
        </div>

        <div>
          <p className="font-hand text-2xl text-brand-deep">hi, I’m</p>
          <h1 className="text-[clamp(2.4rem,1.6rem+3vw,4rem)] font-extrabold leading-none tracking-[-0.04em]">
            {t.name}
          </h1>
          <ul className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
            {t.background.map((b) => (
              <li key={b} className="rounded-pill bg-white/80 px-3 py-1.5">
                {b}
              </li>
            ))}
          </ul>
          <dl className="mt-8 grid grid-cols-3 gap-3">
            {[
              {
                k: "Rating",
                v: String(t.rating),
                extra: <Stars value={t.rating} size={12} />,
              },
              { k: "Students", v: t.students.toLocaleString("en-IN") },
              { k: "Years teaching", v: String(t.years) },
            ].map((s) => (
              <div
                key={s.k}
                className="rounded-[24px] border-[1.5px] border-white bg-white/75 p-4"
              >
                <dt className="text-xs font-semibold text-muted">{s.k}</dt>
                <dd className="mt-1 text-3xl font-extrabold tracking-tight">
                  {s.v}
                </dd>
                {s.extra}
              </div>
            ))}
          </dl>
          <section className="mt-8 rounded-[28px] bg-ink p-6 text-white sm:p-8">
            <h2 className="font-hand text-2xl text-brand">in my own words</h2>
            <p className="mt-3 text-lg leading-relaxed text-white/85">
              {t.bio}
            </p>
          </section>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[24px] border-[1.5px] border-white bg-white/75 p-5">
              <h2 className="font-extrabold">Teaches</h2>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {t.skills.map((s) => (
                  <li
                    key={s}
                    className="rounded-pill bg-violet-soft px-3 py-1 text-sm font-semibold text-violet-deep"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-[24px] border-[1.5px] border-white bg-white/75 p-5">
              <h2 className="font-extrabold">Speaks</h2>
              <p className="mt-3 text-sm font-semibold">
                {t.languages.join(", ")}
              </p>
            </div>
          </div>
        </div>
      </div>

      <section className="mt-16">
        <h2 className="text-2xl font-extrabold tracking-tight">
          Courses by {t.name.split(" ")[0]}
        </h2>
        {courses.length ? (
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c, i) => (
              <li key={c.slug}>
                <CourseTile course={c} index={i} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-5 rounded-[28px] border-[1.5px] border-dashed border-ink/15 bg-white/60 p-8 text-center">
            <p className="font-bold">No open courses right now.</p>
            <div className="mt-4">
              <ButtonLink href="/courses" variant="dark">
                Browse all courses
              </ButtonLink>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
