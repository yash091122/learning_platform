import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalog, CatalogSkeleton } from "@/components/site/catalog";
import { AnimatedTitle } from "@/components/motion";

export const metadata: Metadata = {
  title: "All courses",
  description:
    "Live placement-prep courses: DSA, aptitude, core CS, system design, HR rounds and resume reviews. Filter by topic, price, level and start date.",
};

export default function CoursesPage() {
  return (
    <>
      <AnimatedTitle
        as="h1"
        by="words"
        text="Find the course that gets you hired"
        className="mx-auto max-w-[13em] px-5 pt-8 text-center text-[clamp(2.2rem,1.3rem+3.6vw,4.5rem)] leading-[1.03] sm:pt-12"
      />
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog />
      </Suspense>
    </>
  );
}
