import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { courses } from "@/lib/data";
import { CourseWorkspace } from "./view";

export function generateStaticParams() {
  return courses.map((c) => ({ id: c.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/courses/[id]">): Promise<Metadata> {
  const { id } = await params;
  const course = courses.find((c) => c.id === id);
  return { title: course?.title ?? "Course not found" };
}

export default function CoursePage({
  params,
}: PageProps<"/dashboard/courses/[id]">) {
  return (
    <Suspense fallback={<div className="skeleton h-72 rounded-card" />}>
      <CoursePageBody params={params} />
    </Suspense>
  );
}

async function CoursePageBody({
  params,
}: {
  params: PageProps<"/dashboard/courses/[id]">["params"];
}) {
  const { id } = await params;
  const course = courses.find((c) => c.id === id);
  if (!course) notFound();
  return <CourseWorkspace course={course} />;
}
