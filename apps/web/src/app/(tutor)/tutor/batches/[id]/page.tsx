import type { Metadata } from "next";
import { Suspense } from "react";
import { BatchDetail } from "@/components/tutor/batches";
import { tutorBatches } from "@/lib/tutor";

export const metadata: Metadata = { title: "Batch" };
export const generateStaticParams = () =>
  tutorBatches.map((b) => ({ id: b.id }));

export default function Page({ params }: PageProps<"/tutor/batches/[id]">) {
  return (
    <Suspense fallback={<div className="skeleton h-96 rounded-card" />}>
      <BatchContent params={params} />
    </Suspense>
  );
}

async function BatchContent({
  params,
}: {
  params: PageProps<"/tutor/batches/[id]">["params"];
}) {
  const { id } = await params;
  return <BatchDetail key={id} id={id} />;
}
