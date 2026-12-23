import type { Metadata } from "next";
import { CourseReview } from "@/components/admin/catalog";
import { adminCourses } from "@/lib/admin";
import { Suspense } from "react";
import Loading from "@/app/(admin)/admin/loading";

export const metadata: Metadata = { title: "Course review" };
export const generateStaticParams = () =>
  adminCourses.map((c) => ({ id: c.id }));

export default function Page({
  params,
}: PageProps<"/admin/courses/[id]/review">) {
  return (
    <Suspense fallback={<Loading />}>
      <PageBody params={params} />
    </Suspense>
  );
}

/* Reads the URL params inside Suspense so the route shell stays shared and navigation is instant. */
async function PageBody({
  params,
}: Pick<PageProps<"/admin/courses/[id]/review">, "params">) {
  const { id } = await params;
  return <CourseReview key={id} id={id} />;
}
