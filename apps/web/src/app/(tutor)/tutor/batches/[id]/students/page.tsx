import type { Metadata } from "next";
import { Suspense } from "react";
import { BatchStudents } from "@/components/tutor/batches";
import { tutorBatches } from "@/lib/tutor";

export const metadata: Metadata = { title: "Students and attendance" };
export const generateStaticParams = () =>
  tutorBatches.map((b) => ({ id: b.id }));

export default function Page({
  params,
}: PageProps<"/tutor/batches/[id]/students">) {
  return (
    <Suspense fallback={<div className="skeleton h-96 rounded-card" />}>
      <BatchStudentsContent params={params} />
    </Suspense>
  );
}

async function BatchStudentsContent({
  params,
}: {
  params: PageProps<"/tutor/batches/[id]/students">["params"];
}) {
  const { id } = await params;
  return <BatchStudents id={id} />;
}
