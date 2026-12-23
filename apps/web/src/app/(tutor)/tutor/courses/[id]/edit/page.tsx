import type { Metadata } from "next";
import { Suspense } from "react";
import { CourseEditor } from "@/components/tutor/course-editor";
import { tutorCourses } from "@/lib/tutor";

export const metadata: Metadata = { title: "Course editor" };
export const generateStaticParams = () =>
  tutorCourses.map((c) => ({ id: c.id }));

/* New courses get a local id, so the editor looks the course up on the client */
export default function Page({
  params,
}: PageProps<"/tutor/courses/[id]/edit">) {
  return (
    <Suspense fallback={<div className="skeleton h-96 rounded-card" />}>
      <CourseEditorContent params={params} />
    </Suspense>
  );
}

async function CourseEditorContent({
  params,
}: {
  params: PageProps<"/tutor/courses/[id]/edit">["params"];
}) {
  const { id } = await params;
  return <CourseEditor key={id} id={id} />;
}
