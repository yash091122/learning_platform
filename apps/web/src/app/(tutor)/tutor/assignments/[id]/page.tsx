import type { Metadata } from "next";
import { Suspense } from "react";
import { GradingScreen } from "@/components/tutor/grading";
import { tutorAssignments } from "@/lib/tutor";

export const metadata: Metadata = { title: "Grading" };
export const generateStaticParams = () =>
  tutorAssignments.map((a) => ({ id: a.id }));

export default function Page({ params }: PageProps<"/tutor/assignments/[id]">) {
  return (
    <Suspense fallback={<div className="skeleton h-96 rounded-card" />}>
      <AssignmentContent params={params} />
    </Suspense>
  );
}

async function AssignmentContent({
  params,
}: {
  params: PageProps<"/tutor/assignments/[id]">["params"];
}) {
  const { id } = await params;
  return <GradingScreen key={id} id={id} />;
}
