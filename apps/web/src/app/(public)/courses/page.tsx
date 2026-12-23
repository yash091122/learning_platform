import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalog, CatalogSkeleton } from "@/components/site/catalog";
import { PageHeader } from "@/components/site/shell";
import { activeCourses } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "All courses",
  description:
    "Live placement-prep courses: DSA, aptitude, core CS, system design, HR rounds and resume reviews. Filter by topic, price, level and start date.",
};

export default function CoursesPage() {
  return (
    <>
      <PageHeader
        note={`${activeCourses.length} courses, all live`}
        title="Find the course that gets you hired"
        body="Every course runs live on fixed days with a small batch. Filter by topic, budget or when you can start."
      />
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog />
      </Suspense>
    </>
  );
}
