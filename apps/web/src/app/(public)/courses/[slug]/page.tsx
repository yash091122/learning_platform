import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CourseDetail } from "@/components/site/course-detail";
import { CourseTile } from "@/components/site/course-tile";
import { JsonLd } from "@/components/site/json-ld";
import { ButtonLink } from "@/components/kit";
import { activeCourses, COURSES, getCourse, getTutor } from "@/lib/catalog";
import { BRAND } from "@/lib/site";
import { Suspense } from "react";
import Loading from "@/app/(public)/loading";

export function generateStaticParams() {
  return COURSES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const course = getCourse((await params).slug);
  if (!course) return { title: "Course not found" };
  return {
    title: course.title,
    description: course.short,
    robots: course.status === "archived" ? { index: false } : undefined,
  };
}

export default function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  return (
    <Suspense fallback={<Loading />}>
      <CoursePageBody params={params} />
    </Suspense>
  );
}

/* Reads the URL params inside Suspense so the route shell stays shared and navigation is instant. */
async function CoursePageBody({
  params,
}: Pick<PageProps<"/courses/[slug]">, "params">) {
  const course = getCourse((await params).slug);
  if (!course) notFound();

  const similar = activeCourses
    .filter((c) => c.slug !== course.slug && c.category === course.category)
    .slice(0, 3);
  const fill = similar.length ? similar : activeCourses.slice(0, 3);

  if (course.status === "archived") {
    return (
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mx-auto max-w-xl rounded-[32px] border-[1.5px] border-dashed border-ink/20 bg-white/70 p-8 text-center">
          <p className="font-hand text-2xl text-brand-deep">sorry!</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
            {course.title} is not available
          </h1>
          <p className="mt-2 text-muted">
            We retired this course and folded the best parts into newer ones.
            These are a good next step.
          </p>
          <div className="mt-6">
            <ButtonLink href="/courses" arrow>
              Browse courses
            </ButtonLink>
          </div>
        </div>
        <h2 className="mt-14 text-2xl font-extrabold">Similar courses</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:gap-5 xl:grid-cols-4">
          {fill.map((c) => (
            <li key={c.slug}>
              <CourseTile course={c} />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const tutor = getTutor(course.tutor);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Course",
          name: course.title,
          description: course.short,
          provider: { "@type": "Organization", name: BRAND },
          inLanguage: course.language === "English" ? "en" : "hi",
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: course.rating,
            reviewCount: course.reviewCount,
          },
          offers: {
            "@type": "Offer",
            price: course.pricePaise / 100,
            priceCurrency: "INR",
            category: "Paid",
          },
          hasCourseInstance: course.batches.map((b) => ({
            "@type": "CourseInstance",
            courseMode: "Online",
            startDate: b.start,
            instructor: tutor
              ? { "@type": "Person", name: tutor.name }
              : undefined,
          })),
        }}
      />
      <CourseDetail course={course} />
      {!!similar.length && (
        <section className="mx-auto mt-16 max-w-6xl px-5 sm:px-8">
          <h2 className="text-2xl font-extrabold tracking-tight">
            Students also took
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:gap-5 xl:grid-cols-4">
            {similar.map((c) => (
              <li key={c.slug}>
                <CourseTile course={c} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
